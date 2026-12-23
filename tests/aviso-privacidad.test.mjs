import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../src/lib/prisma.ts';
import { crearToken } from '../src/lib/autenticacion.ts';
import { AVISO, construirAviso } from '../src/lib/aviso-privacidad.ts';
import { exigirAdministrador, exigirSesionInterna, exigirGestorColaboradores, esAdministrador } from '../src/lib/permisos.ts';
import { POST as aceptar } from '../src/app/api/aviso-privacidad/route.ts';
import { GET as miOnboarding } from '../src/app/api/colaborador/mi-onboarding/route.ts';
import { GET as catalogo } from '../src/app/api/public/capacitaciones/route.ts';

// HU-023 / CGB-116: aceptar el aviso de privacidad.
process.env.AUTH_SECRET = 'clave-exclusiva-de-pruebas-del-aviso-2026';
process.env.APP_URL = 'http://localhost:3000';

const cuenta = (id, role) => ({ id, email: `${id}@example.com`, name: role, role, activo: true, passwordHash: null });
const ana = cuenta('507f1f77bcf86cd799439021', 'COLABORADOR');
const admin = cuenta('507f1f77bcf86cd799439022', 'ADMINISTRADOR');
const sesiones = { ana, admin };
const tokens = {
  ana: await crearToken(ana, 'ana', process.env.AUTH_SECRET),
  admin: await crearToken(admin, 'admin', process.env.AUTH_SECRET),
};
let aceptaciones;

test.beforeEach(() => {
  aceptaciones = [];
  prisma.sesion.findUnique = async ({ where }) => {
    const usuario = sesiones[where.id];
    return usuario ? { usuarioId: usuario.id, expiraEn: new Date(Date.now() + 60000), usuario } : null;
  };
  prisma.aceptacionAviso.findUnique = async ({ where }) => {
    const { usuarioId, version } = where.usuarioId_version;
    return aceptaciones.find(a => a.usuarioId === usuarioId && a.version === version) ?? null;
  };
  prisma.aceptacionAviso.create = async ({ data }) => {
    if (aceptaciones.some(a => a.usuarioId === data.usuarioId && a.version === data.version)) {
      throw Object.assign(new Error('Unique constraint'), { code: 'P2002' });
    }
    aceptaciones.push({ ...data, aceptadoEn: new Date() });
    return aceptaciones.at(-1);
  };
});

function solicitud(quien, { method = 'GET', body, origen = 'http://localhost:3000' } = {}) {
  return new NextRequest('http://localhost:3000/api/aviso-privacidad', {
    method,
    headers: { origin: origen, 'Content-Type': 'application/json', ...(quien ? { cookie: `cgb_sesion=${tokens[quien]}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
const enviar = (quien, body = { version: AVISO.version }, origen) => aceptar(solicitud(quien, { method: 'POST', body, origen }));

test('HU-023 CA-01 Sin aceptar, las API privadas responden 403', async () => {
  assert.equal((await exigirSesionInterna(solicitud('ana'))).respuesta.status, 403);
  assert.equal((await exigirAdministrador(solicitud('admin'))).status, 403);
  assert.equal(await esAdministrador(solicitud('admin')), false);
  assert.equal((await exigirGestorColaboradores(solicitud('admin'))).status, 403);
  assert.equal((await miOnboarding(solicitud('ana'))).status, 403);
});

test('HU-023 CA-02 El aviso declara versión, fecha y los datos tratados', () => {
  assert.ok(AVISO.version && AVISO.fecha);
  const texto = JSON.stringify(AVISO.secciones);
  for (const dato of ['nombre', 'correo', 'puesto', 'avance', 'microtest', 'inscripciones', 'solicitudes', 'capacitador ve', 'Mis datos', 'Recordar mi correo']) assert.match(texto, new RegExp(dato, 'i'));
});

test('HU-023 CA-02 Sin configurar, titular y contacto quedan pendientes y el plazo es el provisional', () => {
  const texto = titulo => AVISO.secciones.find(s => s.titulo === titulo).texto;
  for (const titulo of ['Titular', 'Contacto']) assert.match(texto(titulo), /Pendiente de definir/);
  assert.match(texto('Cuánto tiempo'), /12 meses/);
});

test('HU-023 CA-03 La versión cambia sola si cambia lo configurado', () => {
  const base = construirAviso({}).version;
  assert.equal(construirAviso({}).version, base);
  for (const entorno of [{ AVISO_TITULAR: 'Otra entidad' }, { AVISO_CONTACTO: 'x@example.com' }, { PLAZO_CONSERVACION_DIAS: '30' }]) {
    assert.notEqual(construirAviso(entorno).version, base, JSON.stringify(entorno));
  }
  assert.match(JSON.stringify(construirAviso({ PLAZO_CONSERVACION_DIAS: '30' }).secciones), /30 días/);
});

test('HU-023 CA-03 Aceptar guarda usuario, versión y fecha, y habilita el acceso', async () => {
  const respuesta = await enviar('ana');
  assert.equal(respuesta.status, 200);
  assert.equal((await respuesta.json()).destino, '/colaborador');
  assert.equal(aceptaciones[0].usuarioId, ana.id);
  assert.equal(aceptaciones[0].version, AVISO.version);
  assert.ok(aceptaciones[0].aceptadoEn instanceof Date);
  assert.ok((await exigirSesionInterna(solicitud('ana'))).usuario);
  assert.equal((await enviar('ana')).status, 200); // repetir no duplica
  assert.equal(aceptaciones.length, 1);
});

test('HU-023 CA-03 Una versión anterior aceptada no basta', async () => {
  aceptaciones.push({ usuarioId: ana.id, version: 'anterior', aceptadoEn: new Date() });
  assert.equal((await exigirSesionInterna(solicitud('ana'))).respuesta.status, 403);
});

test('HU-023 CA-04 Sin sesión, desde otro origen o con otra versión no se guarda nada', async () => {
  assert.equal((await enviar(null)).status, 401);
  assert.equal((await enviar('ana', undefined, 'https://malo.example')).status, 403);
  assert.equal((await enviar('ana', { version: 'anterior' })).status, 409);
  assert.equal(aceptaciones.length, 0);
});

test('HU-023 El usuario aceptante sale de la sesión, nunca del cuerpo', async () => {
  await enviar('ana', { version: AVISO.version, usuarioId: admin.id });
  assert.equal(aceptaciones[0].usuarioId, ana.id);
});

test('HU-023 CA-05 El catálogo público no envía cookies', async () => {
  prisma.capacitacion.findMany = async () => [];
  const respuesta = await catalogo(new NextRequest('http://localhost:3000/api/public/capacitaciones'));
  assert.equal(respuesta.status, 200);
  assert.equal(respuesta.headers.get('set-cookie'), null);
});
