import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../src/lib/prisma.ts';
import { crearToken, NOMBRE_COOKIE } from '../src/lib/autenticacion.ts';
import { POST as inscribir, GET as listar } from '../src/app/api/sesiones/[id]/inscripciones/route.ts';
import { DELETE as cancelar } from '../src/app/api/sesiones/[id]/inscripciones/[inscripcionId]/route.ts';

process.env.AUTH_SECRET = 'clave-exclusiva-de-pruebas-inscripcion-2026';
process.env.APP_URL = 'http://localhost:3000';

const sesionId = '507f1f77bcf86cd799439041';
const colaboradorId = '507f1f77bcf86cd799439051';
const admin = { id: '507f1f77bcf86cd799439021', email: 'admin@example.com', name: 'Admin', role: 'ADMINISTRADOR', activo: true, passwordHash: null };
const colaborador = { id: '507f1f77bcf86cd799439022', email: 'ana@example.com', name: 'Ana', role: 'COLABORADOR', activo: true, passwordHash: null };
const tokenAdmin = await crearToken(admin, 'admin-inscripcion', process.env.AUTH_SECRET);
const tokenColab = await crearToken(colaborador, 'colab-inscripcion', process.env.AUTH_SECRET);

let inscripciones;

function solicitud(queryRole = 'admin', cuerpo) {
  return new NextRequest(`http://localhost:3000/api/sesiones/${sesionId}/inscripciones`, {
    method: cuerpo === undefined ? 'GET' : 'POST',
    headers: {
      origin: 'http://localhost:3000',
      'Content-Type': 'application/json',
      ...(queryRole ? { cookie: `${NOMBRE_COOKIE}=${queryRole === 'admin' ? tokenAdmin : tokenColab}` } : {}),
    },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
  });
}

const ctx = { params: Promise.resolve({ id: sesionId }) };

test.beforeEach(() => {
  inscripciones = [];
  prisma.sesion.findUnique = async ({ where }) => {
    const usuario = where.id === 'admin-inscripcion' ? admin : where.id === 'colab-inscripcion' ? colaborador : null;
    return usuario ? { usuarioId: usuario.id, expiraEn: new Date(Date.now() + 60000), usuario } : null;
  };
  prisma.aceptacionAviso.findUnique = async () => ({ id: 'aceptada' });
  prisma.sesionCapacitacion.findUnique = async () => ({
    id: sesionId,
    estado: 'PROGRAMADA',
    inicio: new Date('2099-12-22T15:00:00Z'),
    cupo: 2,
  });
  prisma.colaborador.findUnique = async () => ({ id: colaboradorId, nombre: 'Ana Torres', email: 'ana@example.com', estado: 'ACTIVO' });
  prisma.inscripcionSesion.findMany = async () => inscripciones.map(item => ({
    ...item,
    colaborador: { id: item.colaboradorId, nombre: 'Ana Torres', email: 'ana@example.com' },
  }));
  prisma.inscripcionSesion.findUnique = async ({ where }) => {
    if (where.sesionId_colaboradorId) return inscripciones.find(item => item.sesionId === where.sesionId_colaboradorId.sesionId && item.colaboradorId === where.sesionId_colaboradorId.colaboradorId) ?? null;
    return inscripciones.find(item => item.id === where.id) ?? null;
  };
  prisma.inscripcionSesion.count = async ({ where }) => inscripciones.filter(item => item.sesionId === where.sesionId && item.estado === 'ACTIVA').length;
  prisma.inscripcionSesion.create = async ({ data }) => {
    const registro = { id: '507f1f77bcf86cd799439061', ...data, canceladaEn: null, canceladaPorId: null, createdAt: new Date(), updatedAt: new Date() };
    inscripciones.push(registro);
    return registro;
  };
  prisma.inscripcionSesion.update = async ({ where, data }) => {
    const registro = inscripciones.find(item => item.id === where.id);
    Object.assign(registro, data);
    return registro;
  };
});

test('HU-017 CA-01/CA-02 API: inscribe activo, aplica cupo y rechaza segundo duplicado', async () => {
  const primera = await inscribir(solicitud('admin', { colaboradorId }), ctx);
  assert.equal(primera.status, 201);
  assert.equal((await primera.json()).cupoLibre, 1);

  const duplicada = await inscribir(solicitud('admin', { colaboradorId }), ctx);
  assert.equal(duplicada.status, 409);
  assert.equal(inscripciones.length, 1);
});

test('HU-017 CA-02: cupo lleno rechaza una nueva inscripción con 409', async () => {
  inscripciones = [
    { id: 'i1', sesionId, colaboradorId, estado: 'ACTIVA', canceladaEn: null, canceladaPorId: null },
    { id: 'i2', sesionId, colaboradorId: '507f1f77bcf86cd799439052', estado: 'ACTIVA', canceladaEn: null, canceladaPorId: null },
  ];
  const tercera = await inscribir(solicitud('admin', { colaboradorId: '507f1f77bcf86cd799439053' }), ctx);
  assert.equal(tercera.status, 409);
  assert.equal(inscripciones.length, 2);
});

test('HU-017 CA-05/CA-06 Seguridad: anónimo y colaborador no consultan ni inscriben', async () => {
  assert.equal((await listar(solicitud(null), ctx)).status, 401);
  assert.equal((await listar(solicitud('colaborador'), ctx)).status, 403);
  assert.equal((await inscribir(solicitud('colaborador', { colaboradorId }), ctx)).status, 403);
});

test('HU-017 CA-06: la lista solo devuelve inscritos activos y datos mínimos', async () => {
  inscripciones = [{ id: 'i1', sesionId, colaboradorId, estado: 'ACTIVA', canceladaEn: null, canceladaPorId: null }];
  const respuesta = await listar(solicitud('admin'), ctx);
  assert.equal(respuesta.status, 200);
  const datos = await respuesta.json();
  assert.deepEqual(datos.inscritos[0], { id: 'i1', colaboradorId, nombre: 'Ana Torres', email: 'ana@example.com', estado: 'ACTIVA' });
});

test('HU-017 CA-04: cancelar una inscripción activa registra cancelación y libera cupo', async () => {
  inscripciones = [{ id: 'i1', sesionId, colaboradorId, estado: 'ACTIVA', canceladaEn: null, canceladaPorId: null }];
  const respuesta = await cancelar(solicitud('admin'), { params: Promise.resolve({ id: sesionId, inscripcionId: 'i1' }) });
  assert.equal(respuesta.status, 200);
  const datos = await respuesta.json();
  assert.equal(datos.inscripcion.estado, 'CANCELADA');
  assert.equal(datos.inscripcion.canceladaPorId, admin.id);
  assert.equal(datos.cupoLibre, 2);
});
