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
  await t.test('CA-01: obtenerSecretoAuth exige AUTH_SECRET >= 32 bytes y no tiene secreto de reserva en el código', async () => {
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

  await t.test('CA-01: POST /api/auth/login responde 503 con Cache-Control: no-store si falta AUTH_SECRET', async () => {
    const { repo } = crearRepoEnMemoria();
    const res = await manejarLoginHttp(
      crearSolicitudLogin({ correo: CUENTA_ADMIN.email, contrasena: CLAVE_ADMIN }),
      { repositorio: repo, entorno: { NODE_ENV: 'production' } },
    );
    assert.equal(res.status, 503);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  });

  await t.test('CA-02: bloquea tras 5 fallos (429 + Retry-After + mensaje genérico), incluso con contraseña correcta, y permite tras ventana T', async () => {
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

  await t.test('CA-02: un acceso correcto antes del umbral reinicia el contador', async () => {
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

  await t.test('CA-03: sin bloqueo cruzado entre orígenes y extracción segura con TRUST_PROXY', async () => {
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

  await t.test('CA-04: cabeceras HTTP de seguridad, CSP con frame-ancestors none y HSTS solo en HTTPS', async () => {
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

  await t.test('CA-05: el job de seguridad en CI ejecuta npm audit sin || echo', () => {
    const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
    assert.ok(ci.includes('npm audit --omit=dev --audit-level=high'));
    assert.equal(ci.includes('|| echo'), false);
  });
});
