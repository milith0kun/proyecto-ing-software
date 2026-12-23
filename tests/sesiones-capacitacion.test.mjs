import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../src/lib/prisma.ts';
import { crearToken } from '../src/lib/autenticacion.ts';
import { crearServicioSesiones, validarSesion } from '../src/lib/sesiones-capacitacion.ts';
import { GET as listar, POST as crear } from '../src/app/api/sesiones/route.ts';
import { PUT as editar } from '../src/app/api/sesiones/[id]/route.ts';
import { POST as cancelar } from '../src/app/api/sesiones/[id]/cancelar/route.ts';

// HU-016 / CGB-81: programar una sesión de capacitación.
process.env.AUTH_SECRET = 'clave-exclusiva-de-pruebas-de-sesiones-2026';
process.env.APP_URL = 'http://localhost:3000';

const capacitacionId = '507f1f77bcf86cd799439011';
const sesionId = '507f1f77bcf86cd799439041';
const cuenta = (id, role) => ({ id, email: `${role}@example.com`, name: role, role, activo: true, passwordHash: null });
const cuentas = { admin: cuenta('507f1f77bcf86cd799439021', 'ADMINISTRADOR'), ana: cuenta('507f1f77bcf86cd799439022', 'COLABORADOR') };
const tokens = {};
for (const [k, v] of Object.entries(cuentas)) tokens[k] = await crearToken(v, k, process.env.AUTH_SECRET);

const datos = { capacitacionId, fecha: '2099-03-10', horaInicio: '09:00', horaFin: '11:00', modalidad: 'PRESENCIAL', lugar: 'Aula 1', cupo: 20 };
let guardadas, capacitacion;
let inscripcionesSesion;

test.beforeEach(() => {
  guardadas = [];
  inscripcionesSesion = [];
  prisma.$transaction = async callback => callback(prisma);
  capacitacion = { id: capacitacionId, titulo: 'Inducción', estado: 'PUBLICADA', ambito: 'INTERNO' };
  prisma.sesion.findUnique = async ({ where }) => cuentas[where.id] && { usuarioId: cuentas[where.id].id, expiraEn: new Date(Date.now() + 60000), usuario: cuentas[where.id] };
  prisma.aceptacionAviso.findUnique = async () => ({ id: 'aceptada' });
  prisma.capacitacion.findUnique = async () => capacitacion;
  prisma.sesionCapacitacion.create = async ({ data }) => { const s = { id: sesionId, historial: [], updatedAt: new Date(), capacitacion, ...data }; guardadas.push(s); return structuredClone(s); };
  prisma.sesionCapacitacion.findMany = async () => structuredClone([...guardadas].sort((a, b) => a.inicio - b.inicio));
  prisma.sesionCapacitacion.findUnique = async ({ where }) => structuredClone(guardadas.find(s => s.id === where.id) ?? null);
  prisma.sesionCapacitacion.updateMany = async ({ where, data }) => {
    const s = guardadas.find(x => x.id === where.id && (!where.updatedAt || x.updatedAt.getTime() === where.updatedAt.getTime()));
    if (!s) return { count: 0 };
    const { historial, ...resto } = data;
    Object.assign(s, resto, { historial: [...s.historial, ...historial.push], updatedAt: new Date(s.updatedAt.getTime() + 1) });
    return { count: 1 };
  };
  prisma.inscripcionSesion.count = async () => 0;
  prisma.inscripcionSesion.updateMany = async ({ where, data }) => {
    const afectadas = inscripcionesSesion.filter(item => item.sesionId === where.sesionId && item.estado === 'ACTIVA');
    for (const item of afectadas) Object.assign(item, data);
    if (afectadas.length > 0) {
      const s = guardadas.find(item => item.id === where.sesionId);
      if (s) s.inscritosActivos = 0;
    }
    return { count: afectadas.length };
  };
  inscripcionesSesion = [];
  prisma.$transaction = async callback => callback(prisma);
});

function pedir(quien, method, body, origen = 'http://localhost:3000') {
  return new NextRequest('http://localhost:3000/api/sesiones', {
    method, headers: { origin: origen, 'Content-Type': 'application/json', ...(quien ? { cookie: `cgb_sesion=${tokens[quien]}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
const ctx = { params: Promise.resolve({ id: sesionId }) };
const nueva = (cambios = {}, quien = 'admin') => crear(pedir(quien, 'POST', { ...datos, ...cambios }));

test('HU-016 CA-01 Crear: queda PROGRAMADA y las horas son de America/Lima', async () => {
  const respuesta = await nueva();
  assert.equal(respuesta.status, 201);
  assert.equal(guardadas[0].estado, 'PROGRAMADA');
  assert.equal(guardadas[0].inicio.toISOString(), '2099-03-10T14:00:00.000Z');
  assert.equal(guardadas[0].fin.toISOString(), '2099-03-10T16:00:00.000Z');
});

test('HU-016 CA-01 Listado ordenado por fecha', async () => {
  await nueva({ fecha: '2099-05-01' });
  await nueva({ fecha: '2099-04-01' });
  const { sesiones } = await (await listar(pedir('admin', 'GET'))).json();
  assert.deepEqual(sesiones.map(s => s.inicio.slice(0, 10)), ['2099-04-01', '2099-05-01']);
});

test('HU-016 CA-02 Validación: responde 400, nombra el campo y no crea', async () => {
  const casos = [
    ['fecha', { fecha: '2000-01-01' }], ['fecha', { fecha: '2099-02-30' }], ['horaFin', { horaFin: '09:00' }],
    ['cupo', { cupo: 0 }], ['cupo', { cupo: 1.5 }], ['lugar', { lugar: '  ' }],
    ['enlace', { modalidad: 'VIRTUAL', enlace: 'http://reunion.example' }], ['enlace', { modalidad: 'VIRTUAL' }],
    ['modalidad', { modalidad: 'MIXTA' }],
  ];
  for (const [campo, cambios] of casos) {
    const respuesta = await nueva(cambios);
    assert.equal(respuesta.status, 400, JSON.stringify(cambios));
    assert.ok((await respuesta.json()).detalles[campo], `${campo}: ${JSON.stringify(cambios)}`);
  }
  assert.equal(guardadas.length, 0);
});

test('HU-016 CA-02 Límite: cupo 1, fin un minuto después e https son válidos', async () => {
  assert.equal((await nueva({ cupo: 1, horaFin: '09:01', modalidad: 'VIRTUAL', enlace: 'https://reunion.example/a' })).status, 201);
  assert.equal(guardadas[0].lugar, null);
});

test('HU-016 CA-02 Límite: «fecha futura» se mide contra el inicio en America/Lima', () => {
  const inicio = new Date('2099-03-10T14:00:00.000Z'); // 09:00 en Lima
  assert.throws(() => validarSesion(datos, inicio), e => !!e.detalles.fecha);
  assert.throws(() => validarSesion(datos, new Date(inicio.getTime() + 1)), e => !!e.detalles.fecha);
  assert.equal(validarSesion(datos, new Date(inicio.getTime() - 1)).inicio.getTime(), inicio.getTime());
});

test('HU-016 CA-01 Solo capacitaciones publicadas e internas', async () => {
  for (const cambio of [{ estado: 'BORRADOR' }, { ambito: 'PUBLICO' }]) {
    capacitacion = { ...capacitacion, estado: 'PUBLICADA', ambito: 'INTERNO', ...cambio };
    assert.equal((await nueva()).status, 400);
  }
  assert.equal(guardadas.length, 0);
});

test('HU-016 CA-03 Editar guarda el valor anterior en el historial', async () => {
  await nueva();
  const respuesta = await editar(pedir('admin', 'PUT', { ...datos, lugar: 'Aula 2' }), ctx);
  assert.equal(respuesta.status, 200);
  assert.equal(guardadas[0].lugar, 'Aula 2');
  assert.deepEqual(guardadas[0].historial.map(h => [h.campo, h.anterior]), [['lugar', 'Aula 1']]);
  assert.equal(guardadas[0].historial[0].usuarioId, cuentas.admin.id);
});

test('HU-016 CA-03 No se reduce el cupo por debajo de los inscritos activos', async () => {
  const registro = { id: sesionId, capacitacionId, estado: 'PROGRAMADA', cupo: 5, inicio: new Date('2099-03-10T14:00:00Z'), fin: new Date('2099-03-10T16:00:00Z'), modalidad: 'PRESENCIAL', lugar: 'Aula 1', enlace: null, historial: [], updatedAt: new Date() };
  let escrituras = 0;
  const servicio = crearServicioSesiones({
    buscarCapacitacion: async () => capacitacion, buscar: async () => registro,
    contarInscritosActivos: async () => 3, actualizar: async () => { escrituras += 1; return 1; },
  });
  await assert.rejects(servicio.editar('u', sesionId, { ...datos, cupo: 2 }), e => e.status === 400 && !!e.detalles.cupo);
  assert.equal(escrituras, 0);
  await servicio.editar('u', sesionId, { ...datos, cupo: 3 });
  assert.equal(escrituras, 1);
});

test('HU-016 CA-04 Cancelar exige motivo, conserva datos y bloquea cambios posteriores', async () => {
  await nueva();
  assert.equal((await cancelar(pedir('admin', 'POST', { motivo: ' ' }), ctx)).status, 400);
  assert.equal((await cancelar(pedir('admin', 'POST', { motivo: 'Sin ponente' }), ctx)).status, 200);
  assert.equal(guardadas[0].estado, 'CANCELADA');
  assert.equal(guardadas[0].motivoCancelacion, 'Sin ponente');
  assert.equal(guardadas[0].lugar, 'Aula 1');
  assert.equal(guardadas[0].historial.at(-1).campo, 'estado');
  assert.equal((await cancelar(pedir('admin', 'POST', { motivo: 'Otra vez' }), ctx)).status, 409);
  assert.equal((await editar(pedir('admin', 'PUT', datos), ctx)).status, 409);
});

test('HU-016 CA-05 Sin sesión 401, colaborador 403, origen ajeno 403, sin escribir', async () => {
  for (const [quien, estado] of [[null, 401], ['ana', 403]]) {
    assert.equal((await nueva({}, quien)).status, estado);
    assert.equal((await editar(pedir(quien, 'PUT', datos), ctx)).status, estado);
    assert.equal((await cancelar(pedir(quien, 'POST', { motivo: 'x' }), ctx)).status, estado);
    assert.equal((await listar(pedir(quien, 'GET'))).status, estado);
  }
  assert.equal((await crear(pedir('admin', 'POST', datos, 'https://malo.example'))).status, 403);
  assert.equal(guardadas.length, 0);
});

test('HU-017: cancelar sesión cancela inscripciones activas y deja cupo libre', async () => {
  await nueva();
  const sesion = guardadas[0];
  sesion.inscritosActivos = 2;
  inscripcionesSesion = [
    { id: 'i1', sesionId: sesionId, estado: 'ACTIVA' },
    { id: 'i2', sesionId: sesionId, estado: 'ACTIVA' },
  ];
  const respuesta = await cancelar(pedir('admin', 'POST', { motivo: 'Cambio de agenda' }), ctx);
  assert.equal(respuesta.status, 200);
  assert.equal(guardadas[0].estado, 'CANCELADA');
  assert.equal(guardadas[0].inscritosActivos, 0);
  assert.equal(inscripcionesSesion.every(item => item.estado === 'CANCELADA'), true);
});

test('HU-016: una sesión iniciada o realizada no se edita ni se cancela', async () => {
  await nueva();
  guardadas[0].inicio = new Date(Date.now() - 3600e3);
  const antes = structuredClone(guardadas[0]);
  assert.equal((await cancelar(pedir('admin', 'POST', { motivo: 'Tarde' }), ctx)).status, 409);
  assert.equal((await editar(pedir('admin', 'PUT', datos), ctx)).status, 409);
  assert.deepEqual(guardadas[0], antes);
});
