import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { prisma } from '../src/lib/prisma.ts';
import { crearToken, NOMBRE_COOKIE } from '../src/lib/autenticacion.ts';

// HU-023 CA-01: redirecciones de las páginas privadas.
process.env.AUTH_SECRET = 'clave-exclusiva-de-pruebas-de-redireccion-2026';

// cookies() solo existe dentro de una petición de Next: se sustituye antes de cargar sesion.ts.
let cookie;
createRequire(import.meta.url)('next/headers').cookies = async () => ({ get: () => cookie && { value: cookie } });
const { usuarioConAviso } = await import('../src/lib/sesion.ts');

const ana = { id: '507f1f77bcf86cd799439021', email: 'ana@example.com', name: 'Ana', role: 'COLABORADOR', activo: true, passwordHash: null };
const token = await crearToken(ana, 'sesion-ana', process.env.AUTH_SECRET);
let aceptacion;

test.beforeEach(() => {
  cookie = token; aceptacion = null;
  prisma.sesion.findUnique = async () => ({ usuarioId: ana.id, expiraEn: new Date(Date.now() + 60000), usuario: ana });
  prisma.aceptacionAviso.findUnique = async () => aceptacion;
});

const redirigeA = destino => error => String(error.digest).split(';')[2] === destino;

test('HU-023 CA-01 Sin sesión redirige al login', async () => {
  cookie = undefined;
  await assert.rejects(usuarioConAviso(), redirigeA('/login'));
});

test('HU-023 CA-01 Si no se puede leer la sesión, redirige al login', async () => {
  prisma.sesion.findUnique = async () => { throw new Error('sin base de datos'); };
  await assert.rejects(usuarioConAviso(), redirigeA('/login'));
});

test('HU-023 CA-01 Sin el aviso vigente aceptado redirige al aviso', async () => {
  await assert.rejects(usuarioConAviso(), redirigeA('/aviso-privacidad'));
});

test('HU-023 CA-03 Con el aviso aceptado entrega el usuario', async () => {
  aceptacion = { id: 'aceptada' };
  assert.equal((await usuarioConAviso()).id, ana.id);
});
