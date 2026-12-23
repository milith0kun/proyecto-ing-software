import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hash } from 'bcryptjs';
import { NextRequest } from 'next/server';
import nextConfig from '../next.config.ts';
import {
  ErrorConfiguracionAuth,
  obtenerSecretoAuth,
  verificarToken,
  crearToken,
} from '../src/lib/autenticacion.ts';
import { construirCabecerasSeguridad } from '../src/lib/cabeceras-seguridad.ts';
import {
  calcularSiguienteFallo,
  ErrorDemasiadosIntentos,
  extraerOrigenCliente,
  POLITICA_INTENTOS_POR_DEFECTO,
  resolverPoliticaIntentos,
  verificarBloqueoActivo,
} from '../src/lib/proteccion-acceso.ts';
import { prisma } from '../src/lib/prisma.ts';
import { repositorioAccesoPrisma } from '../src/lib/repositorio-acceso.ts';
import { derivarClaveIntento } from '../src/lib/servicio-acceso.ts';
import { manejarLoginHttp, manejarLogoutHttp } from '../src/lib/acceso-http.ts';

const SECRETO_VALIDO = 'cgb_test_secret_65a8df241bc489e27304b5618fce1862d7c0e819b5c219f8';
const CLAVE_ADMIN = 'Admin2026!*';
const HASH_ADMIN = await hash(CLAVE_ADMIN, 10);

const CUENTA_ADMIN = {
  id: 'usr_admin_001',
  email: 'admin@cgb.latam',
  name: 'Administrador Institucional',
  role: 'ADMINISTRADOR',
  activo: true,
  passwordHash: HASH_ADMIN,
};

function crearRepoEnMemoria() {
  const intentos = new Map();
  const sesiones = [];
  let seq = 0;
  let verificacionesCuenta = 0;

  const repo = {
    async buscarCuentaPorCorreo(correo) {
      verificacionesCuenta += 1;
      // Simula latencia asíncrona real de consulta + bcrypt para exponer carreras concurrentes
      await new Promise((resolve) => setTimeout(resolve, 2));
      return correo === CUENTA_ADMIN.email ? CUENTA_ADMIN : null;
    },
    async crearSesion(datos) {
      sesiones.push(datos);
    },
    async eliminarSesion(id, usuarioId) {
      const idx = sesiones.findIndex((s) => s.id === id && s.usuarioId === usuarioId);
      if (idx >= 0) sesiones.splice(idx, 1);
    },
    async buscarIntentoAcceso(clave) {
      const r = intentos.get(clave);
      return r ? { ...r } : null;
    },
    async crearIntentoAcceso(datos) {
      if (intentos.has(datos.clave)) {
        const err = new Error('Unique constraint failed');
        err.code = 'P2002';
        throw err;
      }
      const registro = { ...datos, updatedAt: new Date(Date.now() + ++seq) };
      intentos.set(datos.clave, registro);
      return { ...registro };
    },
    async actualizarIntentoAccesoSiNoCambio(clave, previo, datos) {
      const actual = intentos.get(clave);
      const coincideEstado =
        actual &&
        (previo && typeof previo === 'object' && 'fallos' in previo
          ? actual.fallos === previo.fallos &&
            actual.ventanaDesde?.getTime() === previo.ventanaDesde?.getTime() &&
            (actual.bloqueadoHasta?.getTime() ?? null) === (previo.bloqueadoHasta?.getTime() ?? null)
          : actual.updatedAt?.getTime() === previo?.getTime());
      if (!coincideEstado) {
        return { count: 0 };
      }
      intentos.set(clave, {
        ...actual,
        ...datos,
        updatedAt: new Date(Date.now() + ++seq),
      });
      return { count: 1 };
    },
    async reiniciarIntentoAcceso(clave) {
      intentos.delete(clave);
    },
  };

  return {
    repo,
    intentos,
    sesiones,
    obtenerVerificacionesCuenta: () => verificacionesCuenta,
  };
}

function crearSolicitudLogin(body, headersExtra = {}) {
  return new NextRequest('https://academy.cgb.latam/api/auth/login', {
    method: 'POST',
    headers: {
      origin: 'https://academy.cgb.latam',
      'content-type': 'application/json',
      ...headersExtra,
    },
    body: JSON.stringify(body),
  });
}

const silenciarEventos = () => {};

test('HU-025 CA-01: obtenerSecretoAuth exige AUTH_SECRET >= 32 bytes y no tiene secreto de reserva en el código', async () => {
  assert.throws(() => obtenerSecretoAuth({}), ErrorConfiguracionAuth);
  assert.throws(() => obtenerSecretoAuth({ AUTH_SECRET: '   ' }), /32 bytes/);
  assert.throws(() => obtenerSecretoAuth({ AUTH_SECRET: 'secreto-corto-menos-32-bytes' }), /32 bytes/);

  assert.equal(obtenerSecretoAuth({ AUTH_SECRET: `  ${SECRETO_VALIDO}  ` }), SECRETO_VALIDO);

  const fuente = readFileSync(new URL('../src/lib/autenticacion.ts', import.meta.url), 'utf8');
  assert.equal(fuente.includes('cgb-academy-auth-secret-fallback'), false);

  const tokenConOtroSecreto = await crearToken(
    CUENTA_ADMIN,
    'sid_otro',
    'otro-secreto-distinto-de-al-menos-32-bytes-2026',
  );
  assert.equal(await verificarToken(tokenConOtroSecreto, SECRETO_VALIDO), null);
});

test('HU-025 CA-01 y ARQ-15: POST /api/auth/login responde 503 sin AUTH_SECRET y registra evento sin filtrar secretos', async () => {
  const { repo } = crearRepoEnMemoria();
  const eventos = [];
  const res = await manejarLoginHttp(
    crearSolicitudLogin({ correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN }),
    {
      repositorio: repo,
      entorno: { NODE_ENV: 'production' },
      registrarEvento: (nivel, evento, meta) => eventos.push({ nivel, evento, meta }),
    },
  );
  assert.equal(res.status, 503);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(eventos.length, 1);
  assert.equal(eventos[0].nivel, 'error');
  assert.equal(JSON.stringify(eventos[0]).includes(CLAVE_ADMIN), false);
  assert.equal(JSON.stringify(eventos[0]).includes(CUENTA_ADMIN.email), false);
});

test('HU-025 CA-02 y REQ-08: bloquea tras 5 fallos (429 + Retry-After + HMAC con AUTH_SECRET), incluso con clave correcta, y libera tras ventana T', async () => {
  const { repo, intentos, sesiones } = crearRepoEnMemoria();
  let relojMs = new Date('2026-12-21T22:00:00Z').getTime();
  const ahora = () => new Date(relojMs);
  const eventos = [];
  const entorno = {
    AUTH_SECRET: SECRETO_VALIDO,
    NODE_ENV: 'production',
    TRUST_PROXY: 'true',
    AUTH_MAX_INTENTOS: '5',
    AUTH_VENTANA_MIN: '15',
  };

  for (let i = 1; i <= 5; i += 1) {
    const res = await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: 'incorrecta' },
        { 'x-forwarded-for': '203.0.113.10' },
      ),
      {
        repositorio: repo,
        entorno,
        ahora,
        registrarEvento: (nivel, evento, meta) => eventos.push({ nivel, evento, meta }),
      },
    );
    assert.equal(res.status, 401);
    const data = await res.json();
    assert.equal(data.error, 'Credenciales inválidas');
    relojMs += 1000;
  }

  // RNF-007 + REQ-08: clave persistida con HMAC-SHA256 dependiente de AUTH_SECRET (no vulnerable a tabla arcoíris sin secreto)
  const claves = [...intentos.keys()];
  assert.equal(claves.length, 1);
  assert.match(claves[0], /^[a-f0-9]{64}$/);
  assert.equal(claves[0].includes('admin'), false);
  assert.equal(claves[0].includes('203.0.113.10'), false);
  assert.notEqual(
    derivarClaveIntento(CUENTA_ADMIN.email, '203.0.113.10', SECRETO_VALIDO),
    derivarClaveIntento(CUENTA_ADMIN.email, '203.0.113.10', 'otro-secreto-distinto-de-al-menos-32-bytes-2026'),
  );

  // 6to intento dentro de la ventana: 429 con Retry-After y registro de bloqueo (ARQ-15)
  const resBloqueado = await manejarLoginHttp(
    crearSolicitudLogin(
      { correo: CUENTA_ADMIN.email, contrasena: 'incorrecta' },
      { 'x-forwarded-for': '203.0.113.10' },
    ),
    {
      repositorio: repo,
      entorno,
      ahora,
      registrarEvento: (nivel, evento, meta) => eventos.push({ nivel, evento, meta }),
    },
  );
  assert.equal(resBloqueado.status, 429);
  const retryAfter = Number(resBloqueado.headers.get('retry-after'));
  assert.ok(retryAfter > 0 && retryAfter <= 900);
  assert.equal((await resBloqueado.json()).error, 'Credenciales inválidas');
  assert.ok(eventos.some((e) => e.nivel === 'warn'));
  assert.equal(JSON.stringify(eventos).includes(CUENTA_ADMIN.email), false);

  // Durante el bloqueo, ni la contraseña correcta inicia sesión
  const resCorrectaBloqueada = await manejarLoginHttp(
    crearSolicitudLogin(
      { correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN },
      { 'x-forwarded-for': '203.0.113.10' },
    ),
    { repositorio: repo, entorno, ahora, registrarEvento: silenciarEventos },
  );
  assert.equal(resCorrectaBloqueada.status, 429);
  assert.equal(sesiones.length, 0);

  // Pasada la ventana de 15 min, se permite nuevamente
  relojMs += 15 * 60 * 1000 + 1000;
  const resDesbloqueado = await manejarLoginHttp(
    crearSolicitudLogin(
      { correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN },
      { 'x-forwarded-for': '203.0.113.10' },
    ),
    { repositorio: repo, entorno, ahora, registrarEvento: silenciarEventos },
  );
  assert.equal(resDesbloqueado.status, 200);
  assert.equal(sesiones.length, 1);
  assert.equal(intentos.size, 0);
});

test('HU-025 CA-02: tras 4 fallos, el 5.º intento con contraseña correcta inicia sesión (200) y reinicia el contador', async () => {
  const { repo, intentos } = crearRepoEnMemoria();
  const entorno = { AUTH_SECRET: SECRETO_VALIDO, TRUST_PROXY: 'true' };

  for (let i = 0; i < 4; i += 1) {
    const r = await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: 'mal' },
        { 'x-forwarded-for': '198.51.100.5' },
      ),
      { repositorio: repo, entorno, registrarEvento: silenciarEventos },
    );
    assert.equal(r.status, 401);
  }
  assert.equal(intentos.size, 1);

  const ok = await manejarLoginHttp(
    crearSolicitudLogin(
      { correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN },
      { 'x-forwarded-for': '198.51.100.5' },
    ),
    { repositorio: repo, entorno, registrarEvento: silenciarEventos },
  );
  assert.equal(ok.status, 200);
  assert.equal(intentos.size, 0);
});

test('HU-025 CA-02: sin TRUST_PROXY el límite sigue activo', async () => {
  const { repo } = crearRepoEnMemoria();
  let ultima;
  for (let i = 0; i < 6; i += 1) {
    ultima = await manejarLoginHttp(
      crearSolicitudLogin({ correo: CUENTA_ADMIN.email, contrasena: 'mal' }),
      {
        repositorio: repo,
        entorno: { AUTH_SECRET: SECRETO_VALIDO, TRUST_PROXY: 'false' },
        registrarEvento: silenciarEventos,
      },
    );
  }
  assert.equal(ultima.status, 429);
});

test('HU-025 CA-03: con TRUST_PROXY=true o IP de socket aísla por origen, y sin IP verificada limita por correo y avisa en producción', async () => {
  const { repo } = crearRepoEnMemoria();
  const entornoProxy = { AUTH_SECRET: SECRETO_VALIDO, TRUST_PROXY: 'true' };

  for (let i = 0; i < 5; i += 1) {
    await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: 'mal' },
        { 'x-forwarded-for': '1.1.1.1, 203.0.113.10' },
      ),
      { repositorio: repo, entorno: entornoProxy, registrarEvento: silenciarEventos },
    );
  }

  // Falsificar otro prefijo con la misma IP final del proxy sigue bloqueado (toma el último salto)
  const evade = await manejarLoginHttp(
    crearSolicitudLogin(
      { correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN },
      { 'x-forwarded-for': '9.9.9.9, 203.0.113.10' },
    ),
    { repositorio: repo, entorno: entornoProxy, registrarEvento: silenciarEventos },
  );
  assert.equal(evade.status, 429);

  // El mismo correo desde otro origen legítimo no queda bloqueado
  const otroOrigen = await manejarLoginHttp(
    crearSolicitudLogin(
      { correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN },
      { 'x-forwarded-for': '198.51.100.25' },
    ),
    { repositorio: repo, entorno: entornoProxy, registrarEvento: silenciarEventos },
  );
  assert.equal(otroOrigen.status, 200);

  // Sin TRUST_PROXY y sin IP de socket: ignora X-Forwarded-For falso, limita por correo (429 al 6to fallo),
  // no bloquea a otro correo distinto y en producción registra aviso exigiendo TRUST_PROXY=true.
  const { repo: repoSinProxy } = crearRepoEnMemoria();
  const eventosProd = [];
  const entornoSinProxyProd = {
    AUTH_SECRET: SECRETO_VALIDO,
    TRUST_PROXY: 'false',
    NODE_ENV: 'production',
  };
  for (let i = 0; i < 5; i += 1) {
    const fallo = await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: 'mal' },
        { 'x-forwarded-for': `203.0.113.${i + 10}` },
      ),
      {
        repositorio: repoSinProxy,
        entorno: entornoSinProxyProd,
        registrarEvento: (nivel, evento) => eventosProd.push({ nivel, evento }),
      },
    );
    assert.equal(fallo.status, 401);
  }
  assert.ok(eventosProd.some((e) => e.nivel === 'warn' && e.evento.includes('TRUST_PROXY=true')));

  const sextoSinProxy = await manejarLoginHttp(
    crearSolicitudLogin(
      { correo: CUENTA_ADMIN.email, contrasena: 'mal' },
      { 'x-forwarded-for': '198.51.100.99' },
    ),
    { repositorio: repoSinProxy, entorno: entornoSinProxyProd, registrarEvento: silenciarEventos },
  );
  assert.equal(sextoSinProxy.status, 429);

  const otroCorreoNoBloqueado = await manejarLoginHttp(
    crearSolicitudLogin({ correo: 'otro.usuario@cgb.latam', contrasena: 'mal' }),
    { repositorio: repoSinProxy, entorno: entornoSinProxyProd, registrarEvento: silenciarEventos },
  );
  assert.equal(otroCorreoNoBloqueado.status, 401);

  // Con TRUST_PROXY=false pero con IP de socket directa conocida: ignora X-Forwarded-For falso, bloquea esa IP y no a otra IP directa.
  const { repo: repoSocket } = crearRepoEnMemoria();
  const entornoPorDefecto = { AUTH_SECRET: SECRETO_VALIDO, TRUST_PROXY: 'false' };
  for (let i = 0; i < 5; i += 1) {
    const r = await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: 'mal' },
        { 'x-forwarded-for': `10.0.0.${i + 1}` },
      ),
      {
        repositorio: repoSocket,
        entorno: entornoPorDefecto,
        ipDirecta: '192.0.2.10',
        registrarEvento: silenciarEventos,
      },
    );
    assert.equal(r.status, 401);
  }
  const bloqueadoMismoSocket = await manejarLoginHttp(
    crearSolicitudLogin(
      { correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN },
      { 'x-forwarded-for': '10.0.0.250' },
    ),
    {
      repositorio: repoSocket,
      entorno: entornoPorDefecto,
      ipDirecta: '192.0.2.10',
      registrarEvento: silenciarEventos,
    },
  );
  assert.equal(bloqueadoMismoSocket.status, 429);

  const otroSocketPermitido = await manejarLoginHttp(
    crearSolicitudLogin({ correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN }),
    {
      repositorio: repoSocket,
      entorno: entornoPorDefecto,
      ipDirecta: '192.0.2.20',
      registrarEvento: silenciarEventos,
    },
  );
  assert.equal(otroSocketPermitido.status, 200);
});

test('HU-025 PRU-08: repositorioAccesoPrisma filtra updateMany por estado previo exacto (fallos, ventanaDesde, bloqueadoHasta)', async () => {
  const origUpdateMany = prisma.intentoAcceso.updateMany;
  let filtroCapturado = null;
  try {
    prisma.intentoAcceso.updateMany = async ({ where }) => {
      filtroCapturado = where;
      return { count: 1 };
    };
    const t0 = new Date('2026-12-22T10:00:00.000Z');
    const estadoPrevio = { fallos: 3, ventanaDesde: t0, bloqueadoHasta: null };
    const siguiente = { fallos: 4, ventanaDesde: t0, bloqueadoHasta: null };
    const res = await repositorioAccesoPrisma.actualizarIntentoAccesoSiNoCambio(
      'clave_hmac_prueba',
      t0,
      siguiente,
      estadoPrevio,
    );
    assert.equal(res.count, 1);
    assert.deepEqual(filtroCapturado, {
      clave: 'clave_hmac_prueba',
      fallos: 3,
      ventanaDesde: t0,
      bloqueadoHasta: null,
    });
  } finally {
    prisma.intentoAcceso.updateMany = origUpdateMany;
  }
});

test('HU-025 DIS-14 y ARQ-14: reserva atómica previa a bcrypt frena ráfaga de 40 intentos simultáneos (solo 5 verifican clave y 35 reciben 429)', async () => {
  const { repo, obtenerVerificacionesCuenta } = crearRepoEnMemoria();
  const entorno = {
    AUTH_SECRET: SECRETO_VALIDO,
    TRUST_PROXY: 'true',
    AUTH_MAX_INTENTOS: '5',
    AUTH_VENTANA_MIN: '15',
  };

  const respuestas = await Promise.all(
    Array.from({ length: 40 }, (_, idx) =>
      manejarLoginHttp(
        crearSolicitudLogin(
          { correo: CUENTA_ADMIN.email, contrasena: `clave-erronea-${idx}` },
          { 'x-forwarded-for': '203.0.113.77' },
        ),
        { repositorio: repo, entorno, registrarEvento: silenciarEventos },
      ),
    ),
  );

  const total401 = respuestas.filter((r) => r.status === 401).length;
  const total429 = respuestas.filter((r) => r.status === 429).length;
  assert.equal(total401, 5);
  assert.equal(total429, 35);
  assert.equal(obtenerVerificacionesCuenta(), 5);
});

test('HU-025 CA-04: cabeceras HTTP de seguridad, CSP con frame-ancestors none y HSTS solo en HTTPS', async () => {
  const httpHeaders = Object.fromEntries(
    construirCabecerasSeguridad({ APP_URL: 'http://localhost:3000', NODE_ENV: 'production' }).map((h) => [
      h.key,
      h.value,
    ]),
  );
  assert.equal(httpHeaders['X-Content-Type-Options'], 'nosniff');
  assert.equal(httpHeaders['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.equal(httpHeaders['X-Frame-Options'], 'DENY');
  assert.ok(httpHeaders['Permissions-Policy']);
  assert.ok(httpHeaders['Content-Security-Policy'].includes("frame-ancestors 'none'"));
  assert.ok(httpHeaders['Content-Security-Policy'].includes("default-src 'self'"));
  assert.ok(httpHeaders['Content-Security-Policy'].includes("object-src 'none'"));
  assert.equal(httpHeaders['Strict-Transport-Security'], undefined);

  const httpsHeaders = Object.fromEntries(
    construirCabecerasSeguridad({ APP_URL: 'https://academy.cgb.latam', NODE_ENV: 'production' }).map((h) => [
      h.key,
      h.value,
    ]),
  );
  assert.equal(httpsHeaders['Strict-Transport-Security'], 'max-age=31536000; includeSubDomains');

  const reglas = await nextConfig.headers();
  assert.equal(reglas[0].source, '/:path*');
  assert.ok(reglas[0].headers.some((h) => h.key === 'Content-Security-Policy'));
});

test('HU-025 CA-05: el job de seguridad en CI ejecuta npm audit sin || echo', () => {
  const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  assert.ok(ci.includes('npm audit --omit=dev --audit-level=high'));
  assert.equal(ci.includes('|| echo'), false);
});

test('HU-025 PRU-04: valores límite de secreto (31/32/33 bytes), fallos (4/5/6) y ventana (T-1 ms / T)', () => {
  assert.throws(() => obtenerSecretoAuth({ AUTH_SECRET: 'a'.repeat(31) }), ErrorConfiguracionAuth);
  assert.equal(obtenerSecretoAuth({ AUTH_SECRET: 'a'.repeat(32) }), 'a'.repeat(32));
  assert.equal(obtenerSecretoAuth({ AUTH_SECRET: 'a'.repeat(33) }), 'a'.repeat(33));

  const t0 = new Date('2026-12-21T22:00:00Z');
  const r4 = calcularSiguienteFallo(
    { fallos: 3, ventanaDesde: t0, bloqueadoHasta: null },
    new Date(t0.getTime() + 1000),
    POLITICA_INTENTOS_POR_DEFECTO,
  );
  assert.equal(r4.fallos, 4);
  assert.equal(r4.bloqueadoHasta, null);

  const t5 = new Date(t0.getTime() + 2000);
  const r5 = calcularSiguienteFallo(
    { fallos: 4, ventanaDesde: t0, bloqueadoHasta: null },
    t5,
    POLITICA_INTENTOS_POR_DEFECTO,
  );
  assert.equal(r5.fallos, 5);
  assert.equal(r5.bloqueadoHasta?.getTime(), t5.getTime() + POLITICA_INTENTOS_POR_DEFECTO.ventanaMs);

  const finBloqueo = r5.bloqueadoHasta;
  assert.throws(
    () => verificarBloqueoActivo({ fallos: 5, ventanaDesde: t0, bloqueadoHasta: finBloqueo }, new Date(finBloqueo.getTime() - 1)),
    (err) => err instanceof ErrorDemasiadosIntentos && err.retryAfterSeg === 1,
  );
  assert.doesNotThrow(
    () => verificarBloqueoActivo({ fallos: 5, ventanaDesde: t0, bloqueadoHasta: finBloqueo }, finBloqueo),
  );

  const trasBloqueoExacto = calcularSiguienteFallo(
    { fallos: 5, ventanaDesde: t0, bloqueadoHasta: finBloqueo },
    finBloqueo,
    POLITICA_INTENTOS_POR_DEFECTO,
  );
  assert.equal(trasBloqueoExacto.fallos, 1);
  assert.equal(trasBloqueoExacto.bloqueadoHasta, null);

  const antesDeExpirarVentana = calcularSiguienteFallo(
    { fallos: 4, ventanaDesde: t0, bloqueadoHasta: null },
    new Date(t0.getTime() + POLITICA_INTENTOS_POR_DEFECTO.ventanaMs - 1),
    POLITICA_INTENTOS_POR_DEFECTO,
  );
  assert.equal(antesDeExpirarVentana.fallos, 5);
  assert.notEqual(antesDeExpirarVentana.bloqueadoHasta, null);

  const enExpiracionExacta = calcularSiguienteFallo(
    { fallos: 4, ventanaDesde: t0, bloqueadoHasta: null },
    new Date(t0.getTime() + POLITICA_INTENTOS_POR_DEFECTO.ventanaMs),
    POLITICA_INTENTOS_POR_DEFECTO,
  );
  assert.equal(enExpiracionExacta.fallos, 1);
  assert.equal(enExpiracionExacta.bloqueadoHasta, null);

  assert.equal(resolverPoliticaIntentos({ AUTH_MAX_INTENTOS: '0' }).maxIntentos, 5);
  assert.equal(resolverPoliticaIntentos({ AUTH_MAX_INTENTOS: '1' }).maxIntentos, 1);
  assert.equal(resolverPoliticaIntentos({ AUTH_MAX_INTENTOS: '50' }).maxIntentos, 50);
  assert.equal(resolverPoliticaIntentos({ AUTH_MAX_INTENTOS: '51' }).maxIntentos, 5);
  assert.equal(resolverPoliticaIntentos({ AUTH_VENTANA_MIN: '0' }).ventanaMs, 15 * 60 * 1000);
  assert.equal(resolverPoliticaIntentos({ AUTH_VENTANA_MIN: '1' }).ventanaMs, 1 * 60 * 1000);
  assert.equal(resolverPoliticaIntentos({ AUTH_VENTANA_MIN: '1440' }).ventanaMs, 1440 * 60 * 1000);
  assert.equal(resolverPoliticaIntentos({ AUTH_VENTANA_MIN: '1441' }).ventanaMs, 15 * 60 * 1000);
});

test('HU-025 PRU-05: tabla de decisión para extraerOrigenCliente (null si no hay IP verificada) y construirCabecerasSeguridad', () => {
  const tablaOrigen = [
    [{ xForwardedFor: '198.51.100.1' }, true, undefined, '198.51.100.1'],
    [{ xRealIp: '::ffff:198.51.100.2:443' }, true, undefined, '198.51.100.2'],
    [{}, true, '192.0.2.5', '192.0.2.5'],
    [{}, true, undefined, null],
    [{ xForwardedFor: '198.51.100.1' }, false, undefined, null],
    [{}, false, undefined, null],
    [{ xForwardedFor: '198.51.100.1' }, false, '192.0.2.9', '192.0.2.9'],
  ];
  for (const [cabeceras, confiarProxy, ipDirecta, esperado] of tablaOrigen) {
    assert.equal(extraerOrigenCliente(cabeceras, confiarProxy, ipDirecta), esperado);
  }

  const tablaCabeceras = [
    [{ APP_URL: 'https://cgb.latam', NODE_ENV: 'production' }, true, false],
    [{ APP_URL: 'http://localhost:3000', NODE_ENV: 'production' }, false, false],
    [{ APP_URL: 'https://cgb.latam', NODE_ENV: 'development' }, true, true],
    [{ APP_URL: 'http://localhost:3000', NODE_ENV: 'development' }, false, true],
  ];
  for (const [entorno, esperaHsts, esperaEval] of tablaCabeceras) {
    const mapa = Object.fromEntries(construirCabecerasSeguridad(entorno).map((h) => [h.key, h.value]));
    assert.equal(Boolean(mapa['Strict-Transport-Security']), esperaHsts);
    assert.equal(mapa['Content-Security-Policy'].includes("'unsafe-eval'"), esperaEval);
  }
});

test('HU-025 PRU-08: manejarLogoutHttp valida mismo origen (403), limpia sesión (200) y registra fallo 503', async () => {
  const { repo, sesiones } = crearRepoEnMemoria();
  const token = await crearToken(CUENTA_ADMIN, 'sid_logout_1', SECRETO_VALIDO);
  await repo.crearSesion({
    id: 'sid_logout_1',
    usuarioId: CUENTA_ADMIN.id,
    expiraEn: new Date(Date.now() + 60000),
  });

  const cruzado = await manejarLogoutHttp(
    new NextRequest('https://academy.cgb.latam/api/auth/logout', {
      method: 'POST',
      headers: { origin: 'https://atacante.example' },
    }),
    { repositorio: repo, entorno: { AUTH_SECRET: SECRETO_VALIDO }, registrarEvento: silenciarEventos },
  );
  assert.equal(cruzado.status, 403);
  assert.equal(sesiones.length, 1);

  const ok = await manejarLogoutHttp(
    new NextRequest('https://academy.cgb.latam/api/auth/logout', {
      method: 'POST',
      headers: {
        origin: 'https://academy.cgb.latam',
        cookie: `cgb_sesion=${token}`,
      },
    }),
    { repositorio: repo, entorno: { AUTH_SECRET: SECRETO_VALIDO }, registrarEvento: silenciarEventos },
  );
  assert.equal(ok.status, 200);
  assert.equal(sesiones.length, 0);

  const eventos = [];
  const fallo = await manejarLogoutHttp(
    new NextRequest('https://academy.cgb.latam/api/auth/logout', {
      method: 'POST',
      headers: { origin: 'https://academy.cgb.latam' },
    }),
    {
      repositorio: repo,
      entorno: {},
      registrarEvento: (nivel, evento) => eventos.push({ nivel, evento }),
    },
  );
  assert.equal(fallo.status, 503);
  assert.equal(eventos.length, 1);
  assert.equal(eventos[0].nivel, 'error');
});
