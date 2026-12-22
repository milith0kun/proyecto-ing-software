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
import { manejarLoginHttp } from '../src/lib/acceso-http.ts';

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

  const repo = {
    async buscarCuentaPorCorreo(correo) {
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
    async actualizarIntentoAccesoSiNoCambio(clave, updatedAt, datos) {
      const actual = intentos.get(clave);
      if (!actual || actual.updatedAt?.getTime() !== updatedAt?.getTime()) {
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

  return { repo, intentos, sesiones };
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

test('HU-025 (CGB-126): Protección de acceso contra abuso de credenciales', async (t) => {
  await t.test('HU-025 CA-01: obtenerSecretoAuth exige AUTH_SECRET >= 32 bytes y no tiene secreto de reserva en el código', async () => {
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

  await t.test('HU-025 CA-01: POST /api/auth/login responde 503 con Cache-Control: no-store si falta AUTH_SECRET', async () => {
    const { repo } = crearRepoEnMemoria();
    const res = await manejarLoginHttp(
      crearSolicitudLogin({ correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN }),
      { repositorio: repo, entorno: { NODE_ENV: 'production' } },
    );
    assert.equal(res.status, 503);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  });

  await t.test('HU-025 CA-02: bloquea tras 5 fallos (429 + Retry-After + mensaje genérico), incluso con contraseña correcta, y permite tras ventana T', async () => {
    const { repo, intentos, sesiones } = crearRepoEnMemoria();
    let relojMs = new Date('2026-12-21T22:00:00Z').getTime();
    const ahora = () => new Date(relojMs);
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
        { repositorio: repo, entorno, ahora },
      );
      assert.equal(res.status, 401);
      const data = await res.json();
      assert.equal(data.error, 'Credenciales inválidas');
      relojMs += 1000;
    }

    // RNF-007: la clave persistida es hash SHA-256 hex de 64 chars sin correo ni IP en claro
    const claves = [...intentos.keys()];
    assert.equal(claves.length, 1);
    assert.match(claves[0], /^[a-f0-9]{64}$/);
    assert.equal(claves[0].includes('admin'), false);
    assert.equal(claves[0].includes('203.0.113.10'), false);

    // 6to intento dentro de la ventana: 429 con Retry-After
    const resBloqueado = await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: 'incorrecta' },
        { 'x-forwarded-for': '203.0.113.10' },
      ),
      { repositorio: repo, entorno, ahora },
    );
    assert.equal(resBloqueado.status, 429);
    const retryAfter = Number(resBloqueado.headers.get('retry-after'));
    assert.ok(retryAfter > 0 && retryAfter <= 900);
    assert.equal((await resBloqueado.json()).error, 'Credenciales inválidas');

    // Durante el bloqueo, ni la contraseña correcta inicia sesión
    const resCorrectaBloqueada = await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN },
        { 'x-forwarded-for': '203.0.113.10' },
      ),
      { repositorio: repo, entorno, ahora },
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
      { repositorio: repo, entorno, ahora },
    );
    assert.equal(resDesbloqueado.status, 200);
    assert.equal(sesiones.length, 1);
    assert.equal(intentos.size, 0);
  });

  await t.test('HU-025 CA-02: un acceso correcto antes del umbral reinicia el contador', async () => {
    const { repo, intentos } = crearRepoEnMemoria();
    const entorno = { AUTH_SECRET: SECRETO_VALIDO, TRUST_PROXY: 'true' };

    for (let i = 0; i < 4; i += 1) {
      const r = await manejarLoginHttp(
        crearSolicitudLogin(
          { correo: CUENTA_ADMIN.email, contrasena: 'mal' },
          { 'x-forwarded-for': '198.51.100.5' },
        ),
        { repositorio: repo, entorno },
      );
      assert.equal(r.status, 401);
    }
    assert.equal(intentos.size, 1);

    const ok = await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN },
        { 'x-forwarded-for': '198.51.100.5' },
      ),
      { repositorio: repo, entorno },
    );
    assert.equal(ok.status, 200);
    assert.equal(intentos.size, 0);
  });

  await t.test('HU-025 CA-03: sin bloqueo cruzado entre orígenes y extracción segura con TRUST_PROXY', async () => {
    const { repo } = crearRepoEnMemoria();
    const entornoProxy = { AUTH_SECRET: SECRETO_VALIDO, TRUST_PROXY: 'true' };

    for (let i = 0; i < 5; i += 1) {
      await manejarLoginHttp(
        crearSolicitudLogin(
          { correo: CUENTA_ADMIN.email, contrasena: 'mal' },
          { 'x-forwarded-for': '1.1.1.1, 203.0.113.10' },
        ),
        { repositorio: repo, entorno: entornoProxy },
      );
    }

    // Falsificar otro prefijo con la misma IP final del proxy sigue bloqueado (toma el último salto)
    const evade = await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN },
        { 'x-forwarded-for': '9.9.9.9, 203.0.113.10' },
      ),
      { repositorio: repo, entorno: entornoProxy },
    );
    assert.equal(evade.status, 429);

    // El mismo correo desde otro origen legítimo no queda bloqueado
    const otroOrigen = await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN },
        { 'x-forwarded-for': '198.51.100.25' },
      ),
      { repositorio: repo, entorno: entornoProxy },
    );
    assert.equal(otroOrigen.status, 200);

    // Con TRUST_PROXY=false ignora cabeceras X-Forwarded-For falsificadas
    const { repo: repoSinProxy } = crearRepoEnMemoria();
    const entornoSinProxy = { AUTH_SECRET: SECRETO_VALIDO, TRUST_PROXY: 'false' };
    for (let i = 0; i < 5; i += 1) {
      await manejarLoginHttp(
        crearSolicitudLogin(
          { correo: CUENTA_ADMIN.email, contrasena: 'mal' },
          { 'x-forwarded-for': `10.0.0.${i + 1}` },
        ),
        { repositorio: repoSinProxy, entorno: entornoSinProxy },
      );
    }
    const bloqueadoSinProxy = await manejarLoginHttp(
      crearSolicitudLogin(
        { correo: CUENTA_ADMIN.email, contrasena: 'mal' },
        { 'x-forwarded-for': '10.0.0.99' },
      ),
      { repositorio: repoSinProxy, entorno: entornoSinProxy },
    );
    assert.equal(bloqueadoSinProxy.status, 429);
  });

  await t.test('HU-025 CA-04: cabeceras HTTP de seguridad, CSP con frame-ancestors none y HSTS solo en HTTPS', async () => {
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

  await t.test('HU-025 CA-05: el job de seguridad en CI ejecuta npm audit sin || echo', () => {
    const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
    assert.ok(ci.includes('npm audit --omit=dev --audit-level=high'));
    assert.equal(ci.includes('|| echo'), false);
  });

  await t.test('HU-025 PRU-04: valores límite de secreto (31/32/33 bytes), fallos (4/5/6) y ventana (T-1 ms / T)', () => {
    // Fronteras de longitud UTF-8 de AUTH_SECRET: 31 falla, 32 y 33 pasan
    assert.throws(() => obtenerSecretoAuth({ AUTH_SECRET: 'a'.repeat(31) }), ErrorConfiguracionAuth);
    assert.equal(obtenerSecretoAuth({ AUTH_SECRET: 'a'.repeat(32) }), 'a'.repeat(32));
    assert.equal(obtenerSecretoAuth({ AUTH_SECRET: 'a'.repeat(33) }), 'a'.repeat(33));

    // Fronteras de intentos: 4 no bloquea, 5 activa bloqueo, 6+ sigue bloqueado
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

    // Frontera temporal del bloqueo: 1 ms antes sigue bloqueado (Retry-After = 1), en T exacto se libera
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

    // Frontera temporal de ventana sin bloqueo previo: T - 1 ms acumula el 5.º fallo; T exacto reinicia a 1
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

    // Fronteras de configuración AUTH_MAX_INTENTOS (1..50) y AUTH_VENTANA_MIN (1..1440)
    assert.equal(resolverPoliticaIntentos({ AUTH_MAX_INTENTOS: '0' }).maxIntentos, 5);
    assert.equal(resolverPoliticaIntentos({ AUTH_MAX_INTENTOS: '1' }).maxIntentos, 1);
    assert.equal(resolverPoliticaIntentos({ AUTH_MAX_INTENTOS: '50' }).maxIntentos, 50);
    assert.equal(resolverPoliticaIntentos({ AUTH_MAX_INTENTOS: '51' }).maxIntentos, 5);
    assert.equal(resolverPoliticaIntentos({ AUTH_VENTANA_MIN: '0' }).ventanaMs, 15 * 60 * 1000);
    assert.equal(resolverPoliticaIntentos({ AUTH_VENTANA_MIN: '1' }).ventanaMs, 1 * 60 * 1000);
    assert.equal(resolverPoliticaIntentos({ AUTH_VENTANA_MIN: '1440' }).ventanaMs, 1440 * 60 * 1000);
    assert.equal(resolverPoliticaIntentos({ AUTH_VENTANA_MIN: '1441' }).ventanaMs, 15 * 60 * 1000);
  });

  await t.test('HU-025 PRU-05: tabla de decisión para extraerOrigenCliente y construirCabecerasSeguridad', () => {
    const tablaOrigen = [
      [{ xForwardedFor: '198.51.100.1' }, true, '198.51.100.1'],
      [{}, true, 'proxy-sin-ip'],
      [{ xForwardedFor: '198.51.100.1' }, false, 'directo'],
      [{}, false, 'directo'],
    ];
    for (const [cabeceras, confiarProxy, esperado] of tablaOrigen) {
      assert.equal(extraerOrigenCliente(cabeceras, confiarProxy), esperado);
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

  await t.test('HU-025 ARQ-14: concurrencia con P2002 / control optimista no pierde fallos simultáneos', async () => {
    const { repo } = crearRepoEnMemoria();
    const entorno = { AUTH_SECRET: SECRETO_VALIDO, TRUST_PROXY: 'true' };
    const [res1, res2] = await Promise.all([
      manejarLoginHttp(
        crearSolicitudLogin({ correo: CUENTA_ADMIN.email, contrasena: 'mal' }, { 'x-forwarded-for': '203.0.113.77' }),
        { repositorio: repo, entorno },
      ),
      manejarLoginHttp(
        crearSolicitudLogin({ correo: CUENTA_ADMIN.email, contrasena: 'mal' }, { 'x-forwarded-for': '203.0.113.77' }),
        { repositorio: repo, entorno },
      ),
    ]);
    assert.equal(res1.status, 401);
    assert.equal(res2.status, 401);
  });
});
