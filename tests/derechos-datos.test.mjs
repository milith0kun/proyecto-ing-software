import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../src/lib/prisma.ts';
import {
  crearServicioDerechosDatos,
  ErrorDerechosDatos,
  obtenerPlazoConservacionDias,
  DIA_MS,
} from '../src/lib/derechos-datos.ts';
import { crearRepositorioDerechosDatosPrisma } from '../src/lib/repositorio-derechos-datos.ts';
import {
  manejarGetMisDatos,
  manejarGetSolicitudPropia,
  manejarPostSolicitudPropia,
  manejarPatchResolverSolicitud,
  manejarPostBajaColaborador,
  manejarPostAnonimizarColaborador,
} from '../src/lib/controlador-derechos-datos.ts';
import { autenticar, crearToken, resolverSesion } from '../src/lib/autenticacion.ts';

const SECRETO_PRUEBA = 'secreto-pruebas-hu024-derechos-datos-32bytes!!';

function crearRepositorioDerechosEnMemoria() {
  const usuarios = [
    {
      id: '507f1f77bcf86cd799439011',
      email: 'ana@cgb.latam',
      name: 'Ana Torres',
      role: 'COLABORADOR',
      activo: true,
      passwordHash: '$2b$12$hash-secreto-de-ana-nunca-exponer',
      createdAt: new Date('2026-11-01T10:00:00Z'),
    },
    {
      id: '507f1f77bcf86cd799439012',
      email: 'bruno@cgb.latam',
      name: 'Bruno Diaz',
      role: 'COLABORADOR',
      activo: true,
      passwordHash: '$2b$12$hash-secreto-de-bruno',
      createdAt: new Date('2026-11-02T10:00:00Z'),
    },
    {
      id: '507f1f77bcf86cd799439099',
      email: 'admin@cgb.latam',
      name: 'Admin CGB',
      role: 'ADMINISTRADOR',
      activo: true,
      passwordHash: '$2b$12$hash-admin',
      createdAt: new Date('2026-10-01T10:00:00Z'),
    },
  ];

  const colaboradores = [
    {
      id: '607f1f77bcf86cd799439011',
      userId: '507f1f77bcf86cd799439011',
      nombre: 'Ana Torres',
      email: 'ana@cgb.latam',
      estado: 'ACTIVO',
      progreso: 50,
      puestoNombre: 'Analista de Sistemas',
      rutaNombre: 'Onboarding Ingeniería',
      tokenActivacion: null,
      tokenExpiraEn: null,
      desactivadoEn: null,
      motivoBaja: null,
      anonimizadoEn: null,
      createdAt: new Date('2026-11-01T10:00:00Z'),
    },
    {
      id: '607f1f77bcf86cd799439012',
      userId: '507f1f77bcf86cd799439012',
      nombre: 'Bruno Diaz',
      email: 'bruno@cgb.latam',
      estado: 'PENDIENTE_ACTIVACION',
      progreso: 0,
      puestoNombre: 'QA Engineer',
      rutaNombre: 'Onboarding QA',
      tokenActivacion: 'hash-token-pendiente',
      tokenExpiraEn: new Date('2026-12-30T10:00:00Z'),
      desactivadoEn: null,
      motivoBaja: null,
      anonimizadoEn: null,
      createdAt: new Date('2026-11-02T10:00:00Z'),
    },
  ];

  const sesiones = [
    {
      id: 'ses-ana-1',
      usuarioId: '507f1f77bcf86cd799439011',
      expiraEn: new Date(Date.now() + 1000 * 60 * 60),
    },
  ];

  const progresos = [
    {
      id: 'prog-1',
      usuarioId: '507f1f77bcf86cd799439011',
      capacitacionId: 'cap-1',
      capacitacionTitulo: 'Seguridad de la Información',
      estado: 'COMPLETADA',
      ultimoSlide: 4,
      slidesConfirmados: [1, 2, 3, 4],
      completadaEn: new Date('2026-11-10T15:00:00Z'),
    },
  ];

  const intentos = [
    {
      id: 'int-1',
      usuarioId: '507f1f77bcf86cd799439011',
      evaluacionId: 'eval-1',
      evaluacionTitulo: 'Microtest Seguridad',
      numero: 1,
      aciertos: 4,
      puntaje: 100,
      aprobado: true,
      enviadoEn: new Date('2026-11-10T15:30:00Z'),
    },
  ];

  const aceptaciones = [
    {
      id: 'acep-1',
      usuarioId: '507f1f77bcf86cd799439011',
      version: '2026-12-v1',
      aceptadoEn: new Date('2026-12-22T10:00:00Z'),
    },
  ];

  const solicitudes = [
    {
      id: '707f1f77bcf86cd799439002',
      usuarioId: '507f1f77bcf86cd799439012',
      tipo: 'OPOSICION',
      detalle: 'Solicitud privada de Bruno que Ana no debe poder ver.',
      estado: 'PENDIENTE',
      motivoResolucion: null,
      resueltoPorId: null,
      resueltoEn: null,
      createdAt: new Date('2026-12-20T12:00:00Z'),
    },
  ];

  let contadorSol = 10;

  return {
    usuarios,
    colaboradores,
    sesiones,
    progresos,
    intentos,
    aceptaciones,
    solicitudes,

    async obtenerExpedienteUsuario(usuarioId) {
      const usuario = usuarios.find(u => u.id === usuarioId);
      if (!usuario) return null;
      const col = colaboradores.find(c => c.userId === usuarioId) ?? null;
      return {
        cuenta: {
          id: usuario.id,
          nombre: usuario.name,
          email: usuario.email,
          rol: usuario.role,
          activo: usuario.activo,
          creadoEn: usuario.createdAt,
        },
        colaborador: col
          ? {
              id: col.id,
              nombre: col.nombre,
              email: col.email,
              estado: col.estado,
              puesto: col.puestoNombre,
              rutaAsignada: col.rutaNombre,
              progreso: col.progreso,
              desactivadoEn: col.desactivadoEn,
              anonimizadoEn: col.anonimizadoEn,
            }
          : null,
        progresos: progresos.filter(p => p.usuarioId === usuarioId),
        intentosMicrotest: intentos.filter(i => i.usuarioId === usuarioId),
        aceptacionesAviso: aceptaciones.filter(a => a.usuarioId === usuarioId),
        solicitudesDerechos: solicitudes
          .filter(s => s.usuarioId === usuarioId)
          .map(s => structuredClone(s)),
      };
    },

    async crearSolicitud({ usuarioId, tipo, detalle, ahora }) {
      contadorSol += 1;
      const nueva = {
        id: `707f1f77bcf86cd7994390${contadorSol}`,
        usuarioId,
        tipo,
        detalle,
        estado: 'PENDIENTE',
        motivoResolucion: null,
        resueltoPorId: null,
        resueltoEn: null,
        createdAt: ahora,
      };
      solicitudes.unshift(nueva);
      return structuredClone(nueva);
    },

    async listarSolicitudesPorUsuario(usuarioId) {
      return solicitudes.filter(s => s.usuarioId === usuarioId).map(s => structuredClone(s));
    },

    async buscarSolicitudPorId(solicitudId) {
      const s = solicitudes.find(item => item.id === solicitudId);
      return s ? structuredClone(s) : null;
    },

    async listarSolicitudesAdmin(estado) {
      return solicitudes
        .filter(s => !estado || s.estado === estado)
        .map(s => {
          const u = usuarios.find(usr => usr.id === s.usuarioId);
          const c = colaboradores.find(col => col.userId === s.usuarioId);
          return {
            ...structuredClone(s),
            solicitanteNombre: u?.name ?? c?.nombre ?? 'Sin nombre',
            solicitanteEmail: u?.email ?? c?.email ?? '',
            colaboradorEstado: c?.estado ?? null,
          };
        });
    },

    async resolverSolicitud({ solicitudId, estado, motivoResolucion, resueltoPorId, resueltoEn }) {
      const s = solicitudes.find(item => item.id === solicitudId && item.estado === 'PENDIENTE');
      if (!s) return null;
      s.estado = estado;
      s.motivoResolucion = motivoResolucion;
      s.resueltoPorId = resueltoPorId;
      s.resueltoEn = resueltoEn;
      return structuredClone(s);
    },

    async buscarColaboradorPorId(colaboradorId) {
      const c = colaboradores.find(col => col.id === colaboradorId);
      return c ? structuredClone(c) : null;
    },

    async listarColaboradoresGestion() {
      return colaboradores.map(c => structuredClone(c));
    },

    async desactivarColaborador({ colaboradorId, motivoBaja, desactivadoEn }) {
      const c = colaboradores.find(col => col.id === colaboradorId);
      if (!c) return null;
      c.estado = 'DESACTIVADO';
      c.desactivadoEn = desactivadoEn;
      c.motivoBaja = motivoBaja;
      c.tokenActivacion = null;
      c.tokenExpiraEn = null;
      if (c.userId) {
        const u = usuarios.find(usr => usr.id === c.userId);
        if (u) u.activo = false;
        for (let i = sesiones.length - 1; i >= 0; i -= 1) {
          if (sesiones[i].usuarioId === c.userId) sesiones.splice(i, 1);
        }
      }
      return structuredClone(c);
    },

    async anonimizarColaborador({ colaboradorId, nombreAnonimo, emailAnonimo, anonimizadoEn }) {
      const c = colaboradores.find(col => col.id === colaboradorId);
      if (!c) return null;
      c.nombre = nombreAnonimo;
      c.email = emailAnonimo;
      c.estado = 'ANONIMIZADO';
      c.anonimizadoEn = anonimizadoEn;
      c.tokenActivacion = null;
      c.tokenExpiraEn = null;
      if (c.userId) {
        const u = usuarios.find(usr => usr.id === c.userId);
        if (u) {
          u.name = nombreAnonimo;
          u.email = emailAnonimo;
          u.activo = false;
          u.passwordHash = null;
        }
        for (let i = sesiones.length - 1; i >= 0; i -= 1) {
          if (sesiones[i].usuarioId === c.userId) sesiones.splice(i, 1);
        }
      }
      return structuredClone(c);
    },
  };
}

function crearGuardias({ usuario = null, esAdmin = false } = {}) {
  return {
    async exigirSesion() {
      if (!usuario) {
        return {
          respuesta: new Response(JSON.stringify({ ok: false, error: 'Debes iniciar sesión' }), {
            status: 401,
            headers: { 'content-type': 'application/json' },
          }),
        };
      }
      return { usuario };
    },
    async exigirAdmin() {
      if (!usuario) {
        return {
          respuesta: new Response(JSON.stringify({ ok: false, error: 'Debes iniciar sesión' }), {
            status: 401,
            headers: { 'content-type': 'application/json' },
          }),
        };
      }
      if (!esAdmin) {
        return {
          respuesta: new Response(JSON.stringify({ ok: false, error: 'No tienes permiso para esta acción' }), {
            status: 403,
            headers: { 'content-type': 'application/json' },
          }),
        };
      }
      return { usuario };
    },
  };
}

test('HU-024 CA-01: colaborador autenticado ve y descarga en JSON todos sus datos sin contraseña ni hash', async () => {
  const repo = crearRepositorioDerechosEnMemoria();
  const servicio = crearServicioDerechosDatos(repo);
  const ana = { id: '507f1f77bcf86cd799439011', email: 'ana@cgb.latam', name: 'Ana Torres', role: 'COLABORADOR' };

  const req = new NextRequest('http://localhost:3000/api/colaborador/mis-datos?descargar=1');
  const res = await manejarGetMisDatos(req, servicio, crearGuardias({ usuario: ana }));
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-disposition') ?? '', /attachment; filename="mis-datos-cgb\.json"/);

  const texto = await res.text();
  assert.equal(texto.includes('passwordHash'), false);
  assert.equal(texto.includes('hash-secreto'), false);
  assert.equal(texto.includes('tokenActivacion'), false);

  const cuerpo = JSON.parse(texto);
  assert.equal(cuerpo.ok, true);
  assert.equal(cuerpo.datos.cuenta.email, 'ana@cgb.latam');
  assert.equal(cuerpo.datos.colaborador.puesto, 'Analista de Sistemas');
  assert.equal(cuerpo.datos.progresos.length, 1);
  assert.equal(cuerpo.datos.intentosMicrotest.length, 1);
  assert.equal(cuerpo.datos.aceptacionesAviso.length, 1);
});

test('HU-024 CA-02: aislamiento estricto entre colaboradores y rechazo 401/403 a rutas ajenas o admin', async () => {
  const repo = crearRepositorioDerechosEnMemoria();
  const servicio = crearServicioDerechosDatos(repo);
  const ana = { id: '507f1f77bcf86cd799439011', email: 'ana@cgb.latam', name: 'Ana Torres', role: 'COLABORADOR' };

  // 1. Anónimo recibe 401
  const resAnon = await manejarGetMisDatos(
    new NextRequest('http://localhost:3000/api/colaborador/mis-datos'),
    servicio,
    crearGuardias({ usuario: null }),
  );
  assert.equal(resAnon.status, 401);

  // 2. Ana intenta pedir datos de Bruno pasando ?usuarioId=... -> 403
  const resAjenoQuery = await manejarGetMisDatos(
    new NextRequest('http://localhost:3000/api/colaborador/mis-datos?usuarioId=507f1f77bcf86cd799439012'),
    servicio,
    crearGuardias({ usuario: ana }),
  );
  assert.equal(resAjenoQuery.status, 403);

  // 3. Ana intenta leer la solicitud de Bruno por ID -> 403 sin filtrar datos
  const resSolAjena = await manejarGetSolicitudPropia(
    new NextRequest('http://localhost:3000/api/colaborador/solicitudes-datos/707f1f77bcf86cd799439002'),
    '707f1f77bcf86cd799439002',
    servicio,
    crearGuardias({ usuario: ana }),
  );
  assert.equal(resSolAjena.status, 403);
  const textoSolAjena = await resSolAjena.text();
  assert.equal(textoSolAjena.includes('Bruno'), false);

  // 4. Ana intenta ejecutar baja de colaborador -> 403
  const resBajaCol = await manejarPostBajaColaborador(
    new NextRequest('http://localhost:3000/api/admin/colaboradores/607f1f77bcf86cd799439012/baja', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ motivo: 'Intento no autorizado' }),
    }),
    '607f1f77bcf86cd799439012',
    servicio,
    crearGuardias({ usuario: ana, esAdmin: false }),
  );
  assert.equal(resBajaCol.status, 403);
});

test('HU-024 CA-03: colaborador crea solicitud ARCO (límite 9 vs 10 chars) y admin la resuelve una sola vez', async () => {
  const repo = crearRepositorioDerechosEnMemoria();
  const servicio = crearServicioDerechosDatos(repo);
  const ana = { id: '507f1f77bcf86cd799439011', email: 'ana@cgb.latam', name: 'Ana Torres', role: 'COLABORADOR' };
  const admin = { id: '507f1f77bcf86cd799439099', email: 'admin@cgb.latam', name: 'Admin CGB', role: 'ADMINISTRADOR' };

  // Límite detalle: 9 caracteres se rechaza (400), 10 caracteres se acepta (201)
  const resCorta = await manejarPostSolicitudPropia(
    new NextRequest('http://localhost:3000/api/colaborador/solicitudes-datos', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tipo: 'RECTIFICACION', detalle: '123456789' }),
    }),
    servicio,
    crearGuardias({ usuario: ana }),
  );
  assert.equal(resCorta.status, 400);

  const resCreada = await manejarPostSolicitudPropia(
    new NextRequest('http://localhost:3000/api/colaborador/solicitudes-datos', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tipo: 'RECTIFICACION', detalle: '1234567890' }),
    }),
    servicio,
    crearGuardias({ usuario: ana }),
  );
  assert.equal(resCreada.status, 201);
  const creada = await resCreada.json();
  assert.equal(creada.datos.estado, 'PENDIENTE');
  assert.equal(creada.datos.tipo, 'RECTIFICACION');

  // Admin resuelve como ATENDIDA con motivo y fecha
  const resResuelta = await manejarPatchResolverSolicitud(
    new NextRequest(`http://localhost:3000/api/admin/solicitudes-datos/${creada.datos.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ estado: 'ATENDIDA', motivoResolucion: 'Se actualizó el nombre correctamente.' }),
    }),
    creada.datos.id,
    servicio,
    crearGuardias({ usuario: admin, esAdmin: true }),
  );
  assert.equal(resResuelta.status, 200);
  const resuelta = await resResuelta.json();
  assert.equal(resuelta.datos.estado, 'ATENDIDA');
  assert.ok(resuelta.datos.resueltoEn);

  // Resolver por segunda vez se rechaza con 409
  const resRepetida = await manejarPatchResolverSolicitud(
    new NextRequest(`http://localhost:3000/api/admin/solicitudes-datos/${creada.datos.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ estado: 'RECHAZADA', motivoResolucion: 'Segundo intento no permitido' }),
    }),
    creada.datos.id,
    servicio,
    crearGuardias({ usuario: admin, esAdmin: true }),
  );
  assert.equal(resRepetida.status, 409);
});

test('HU-024 CA-04: baja desactiva cuenta, revoca sesiones activas (401 inmediato), distingue de pendiente y conserva historial', async () => {
  const repo = crearRepositorioDerechosEnMemoria();
  const servicio = crearServicioDerechosDatos(repo);
  const admin = { id: '507f1f77bcf86cd799439099', email: 'admin@cgb.latam', name: 'Admin CGB', role: 'ADMINISTRADOR' };

  // Antes de la baja, la cookie de Ana es válida
  const tokenAna = await crearToken({ id: '507f1f77bcf86cd799439011', role: 'COLABORADOR' }, 'ses-ana-1', SECRETO_PRUEBA);
  const buscarSesionMem = async id => {
    const s = repo.sesiones.find(item => item.id === id);
    if (!s) return null;
    const u = repo.usuarios.find(usr => usr.id === s.usuarioId);
    return u ? { usuarioId: s.usuarioId, expiraEn: s.expiraEn, usuario: u } : null;
  };
  assert.ok(await resolverSesion(tokenAna, SECRETO_PRUEBA, buscarSesionMem));

  // Admin da de baja a Ana
  const resBaja = await manejarPostBajaColaborador(
    new NextRequest('http://localhost:3000/api/admin/colaboradores/607f1f77bcf86cd799439011/baja', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ motivo: 'Cese laboral confirmado por RRHH' }),
    }),
    '607f1f77bcf86cd799439011',
    servicio,
    crearGuardias({ usuario: admin, esAdmin: true }),
  );
  assert.equal(resBaja.status, 200);
  const baja = await resBaja.json();
  assert.equal(baja.datos.estado, 'DESACTIVADO');
  assert.notEqual(baja.datos.estado, 'PENDIENTE_ACTIVACION');
  assert.ok(baja.datos.desactivadoEn);

  // Sesiones eliminadas: su cookie anterior ya no resuelve sesión (-> 401)
  assert.equal(repo.sesiones.length, 0);
  assert.equal(await resolverSesion(tokenAna, SECRETO_PRUEBA, buscarSesionMem), null);

  // No puede iniciar sesión
  await assert.rejects(
    () =>
      autenticar(
        { correo: 'ana@cgb.latam', contrasena: 'cualquier-clave' },
        async email => repo.usuarios.find(u => u.email === email) ?? null,
      ),
    /Credenciales inválidas/,
  );

  // Historial intacto (RNF-010)
  assert.equal(repo.progresos.length, 1);
  assert.equal(repo.intentos.length, 1);
  assert.equal(repo.aceptaciones.length, 1);
});

test('HU-024 CA-05 límites: anonimización manual exige baja previa y plazo exacto al milisegundo, es irreversible y conserva agregados', async () => {
  const repo = crearRepositorioDerechosEnMemoria();
  const servicio = crearServicioDerechosDatos(repo);
  const admin = { id: '507f1f77bcf86cd799439099', email: 'admin@cgb.latam', name: 'Admin CGB', role: 'ADMINISTRADOR' };

  assert.equal(obtenerPlazoConservacionDias({}), 365);
  assert.equal(obtenerPlazoConservacionDias({ PLAZO_CONSERVACION_DIAS: '365' }), 365);
  assert.equal(obtenerPlazoConservacionDias({ PLAZO_CONSERVACION_DIAS: '0' }), 0);

  // 1. Colaborador activo no puede anonimizarse -> 409
  await assert.rejects(
    () => servicio.anonimizarColaborador('607f1f77bcf86cd799439011', new Date('2026-12-22T12:00:00Z'), 30),
    err => err instanceof ErrorDerechosDatos && err.status === 409,
  );

  // 2. Damos de baja el 2026-11-01T00:00:00Z
  const fechaBaja = new Date('2026-11-01T00:00:00Z');
  await servicio.darDeBajaColaborador('607f1f77bcf86cd799439011', 'Fin de contrato', fechaBaja);

  // 3. 1 ms ANTES de cumplirse los 30 días -> rechazado (409)
  const unMsAntes = new Date(fechaBaja.getTime() + 30 * DIA_MS - 1);
  await assert.rejects(
    () => servicio.anonimizarColaborador('607f1f77bcf86cd799439011', unMsAntes, 30),
    err => err instanceof ErrorDerechosDatos && err.status === 409,
  );

  // 4. En el instante EXACTO de los 30 días -> aceptado
  const instanteExacto = new Date(fechaBaja.getTime() + 30 * DIA_MS);
  const anon = await servicio.anonimizarColaborador('607f1f77bcf86cd799439011', instanteExacto, 30);
  assert.equal(anon.estado, 'ANONIMIZADO');
  assert.ok(anon.anonimizadoEn);
  assert.equal(anon.nombre.includes('Ana'), false);
  assert.equal(anon.email.includes('ana@'), false);
  assert.match(anon.email, /^anon-[a-f0-9]+@anonimizado\.cgb\.invalid$/);

  const userAnon = repo.usuarios.find(u => u.id === '507f1f77bcf86cd799439011');
  assert.equal(userAnon?.activo, false);
  assert.equal(userAnon?.passwordHash, null);
  assert.equal(userAnon?.email, anon.email);

  // 5. Los agregados/historial se conservan intactos
  assert.equal(repo.progresos.length, 1);
  assert.equal(repo.intentos.length, 1);
  assert.equal(repo.aceptaciones.length, 1);

  // 6. Irreversible: no se puede volver a dar de baja ni volver a anonimizar (409)
  const resReAnon = await manejarPostAnonimizarColaborador(
    new NextRequest('http://localhost:3000/api/admin/colaboradores/607f1f77bcf86cd799439011/anonimizar', {
      method: 'POST',
    }),
    '607f1f77bcf86cd799439011',
    servicio,
    crearGuardias({ usuario: admin, esAdmin: true }),
  );
  assert.equal(resReAnon.status, 409);
});

// HU-024 (PRU-03/PRU-04): fronteras de longitud y tipo inválido que hoy no detecta ninguna prueba.
test('HU-024 CA-03 límite: tipo inválido se rechaza y el detalle admite hasta 1000 caracteres', async () => {
  const servicio = crearServicioDerechosDatos(crearRepositorioDerechosEnMemoria());
  const ana = '507f1f77bcf86cd799439011';
  await assert.rejects(
    servicio.crearSolicitud(ana, { tipo: 'BORRAR_TODO', detalle: 'detalle suficiente' }),
    e => e.status === 400,
  );
  await assert.doesNotReject(
    servicio.crearSolicitud(ana, { tipo: 'RECTIFICACION', detalle: 'a'.repeat(1000) }),
  );
  await assert.rejects(
    servicio.crearSolicitud(ana, { tipo: 'RECTIFICACION', detalle: 'a'.repeat(1001) }),
    e => e.status === 400,
  );
});

test('HU-024 CA-04 límite: el motivo de baja admite de 5 a 500 caracteres', async () => {
  const idColaborador = '607f1f77bcf86cd799439011';
  for (const [largo, ok] of [
    [4, false],
    [501, false],
    [5, true],
    [500, true],
  ]) {
    const servicio = crearServicioDerechosDatos(crearRepositorioDerechosEnMemoria());
    const intento = servicio.darDeBajaColaborador(idColaborador, 'm'.repeat(largo));
    if (ok) await assert.doesNotReject(intento, `motivo de ${largo}`);
    else await assert.rejects(intento, e => e.status === 400, `motivo de ${largo}`);
  }
});

test('HU-024 adaptador Prisma: exporta inscripciones, borra sesiones al dar de baja y limpia textos libres + desactiva al anonimizar', async () => {
  const origUserFindUnique = prisma.user.findUnique;
  const origTransaction = prisma.$transaction;

  let sesionesBorradas = 0;
  let userActualizadoBaja = null;
  let userActualizadoAnon = null;
  let colActualizadoAnon = null;
  let solicitudesAnonimizadas = null;

  prisma.user.findUnique = async () => ({
    id: '507f1f77bcf86cd799439011',
    name: 'Ana Torres',
    email: 'ana@cgb.latam',
    role: 'COLABORADOR',
    activo: true,
    createdAt: new Date('2026-11-01T10:00:00Z'),
    colaborador: {
      id: '607f1f77bcf86cd799439011',
      nombre: 'Ana Torres',
      email: 'ana@cgb.latam',
      estado: 'ACTIVO',
      progreso: 50,
      desactivadoEn: null,
      anonimizadoEn: null,
      puesto: { nombre: 'Analista' },
      rutaOnboarding: { titulo: 'Onboarding', nombre: null },
      inscripcionesSesion: [{
        id: 'insc-1',
        sesionId: 'ses-1',
        estado: 'ACTIVA',
        sesion: { inicio: new Date('2026-12-20T14:00:00Z'), capacitacion: { titulo: 'Seguridad' } },
      }],
    },
    progresos: [],
    intentosEvaluacion: [],
    aceptacionesAviso: [],
    solicitudesDatos: [],
  });

  const crearTx = estadoInicial => ({
    colaborador: {
      findUnique: async () => ({
        id: '607f1f77bcf86cd799439011',
        userId: '507f1f77bcf86cd799439011',
        estado: estadoInicial,
      }),
      update: async ({ data }) => {
        if (data.estado === 'ANONIMIZADO') colActualizadoAnon = data;
        return {
          id: '607f1f77bcf86cd799439011',
          userId: '507f1f77bcf86cd799439011',
          nombre: data.nombre ?? 'Ana Torres',
          email: data.email ?? 'ana@cgb.latam',
          estado: data.estado,
          progreso: 50,
          desactivadoEn: data.desactivadoEn ?? new Date('2026-01-01T00:00:00Z'),
          motivoBaja: data.motivoBaja ?? null,
          anonimizadoEn: data.anonimizadoEn ?? null,
          createdAt: new Date('2026-11-01T10:00:00Z'),
          puesto: null,
          rutaOnboarding: null,
        };
      },
    },
    user: {
      update: async ({ data }) => {
        if (estadoInicial === 'ACTIVO') userActualizadoBaja = data;
        else userActualizadoAnon = data;
        return data;
      },
    },
    sesion: {
      deleteMany: async () => {
        sesionesBorradas += 1;
        return { count: 2 };
      },
    },
    solicitudDerechos: {
      updateMany: async ({ data }) => {
        solicitudesAnonimizadas = data;
        return { count: 1 };
      },
    },
    inscripcionSesion: {
      findMany: async () => [{ id: 'insc-1', sesionId: 'ses-1', estado: 'ACTIVA' }],
      updateMany: async () => ({ count: 1 }),
    },
    sesionCapacitacion: {
      findUnique: async () => ({ inscritosActivos: 1 }),
      update: async () => ({}),
    },
  });

  try {
    const repo = crearRepositorioDerechosDatosPrisma();

    const exp = await repo.obtenerExpedienteUsuario('507f1f77bcf86cd799439011');
    assert.equal(exp.inscripcionesSesion.length, 1);
    assert.equal(exp.inscripcionesSesion[0].capacitacionTitulo, 'Seguridad');
    const misDatos = await crearServicioDerechosDatos(repo).obtenerMisDatos('507f1f77bcf86cd799439011');
    assert.equal(misDatos.inscripcionesSesion.length, 1);

    prisma.$transaction = async fn => fn(crearTx('ACTIVO'));
    await repo.desactivarColaborador({
      colaboradorId: '607f1f77bcf86cd799439011',
      motivoBaja: 'Fin de vínculo laboral',
      desactivadoEn: new Date('2026-12-22T12:00:00Z'),
    });
    assert.equal(userActualizadoBaja?.activo, false);
    assert.equal(sesionesBorradas, 1);

    prisma.$transaction = async fn => fn(crearTx('DESACTIVADO'));
    await repo.anonimizarColaborador({
      colaboradorId: '607f1f77bcf86cd799439011',
      nombreAnonimo: 'Colaborador anonimizado (anon-1234)',
      emailAnonimo: 'anon-1234@anonimizado.cgb.invalid',
      anonimizadoEn: new Date('2027-12-23T12:00:00Z'),
    });
    assert.equal(userActualizadoAnon?.activo, false);
    assert.equal(userActualizadoAnon?.passwordHash, null);
    assert.equal(colActualizadoAnon?.motivoBaja, '[Anonimizado]');
    assert.deepEqual(solicitudesAnonimizadas, {
      detalle: '[Anonimizado]',
      motivoResolucion: '[Anonimizado]',
    });
    assert.equal(sesionesBorradas, 2);
  } finally {
    prisma.user.findUnique = origUserFindUnique;
    prisma.$transaction = origTransaction;
  }
});

test('HU-017/HU-024: desactivar colaborador cancela inscripciones y libera cupos', async () => {
  const originalTransaction = prisma.$transaction;
  try {
    let inscripciones = [
      { id: 'i1', sesionId: 's1', colaboradorId: '607f1f77bcf86cd799439011', estado: 'ACTIVA', inicio: new Date('2099-01-01T15:00:00Z') },
      { id: 'i0', sesionId: 's0', colaboradorId: '607f1f77bcf86cd799439011', estado: 'ACTIVA', inicio: new Date('2020-01-01T15:00:00Z') },
    ];
    let cupoSesion = 1;
    const tx = {
      colaborador: {
        findUnique: async () => ({ id: '607f1f77bcf86cd799439011', userId: '507f1f77bcf86cd799439011', estado: 'ACTIVO' }),
        update: async () => ({ id: '607f1f77bcf86cd799439011', userId: '507f1f77bcf86cd799439011', nombre: 'Ana', email: 'ana@example.com', estado: 'DESACTIVADO', desactivadoEn: new Date(), motivoBaja: 'Fin de contrato', anonimizadoEn: null, createdAt: new Date(), progreso: 50, puesto: null, rutaOnboarding: null }),
      },
      user: { update: async () => ({}), },
      sesion: { deleteMany: async () => ({ count: 1 }), },
      inscripcionSesion: {
        findMany: async ({ where }) => inscripciones.filter(item => !where.sesion || item.inicio > where.sesion.inicio.gt),
        updateMany: async ({ where, data }) => {
          const ids = where.id?.in ?? inscripciones.map(item => item.id);
          inscripciones = inscripciones.map(item => (ids.includes(item.id) ? { ...item, ...data } : item));
          return { count: ids.length };
        },
      },
      sesionCapacitacion: {
        findUnique: async () => ({ inscritosActivos: cupoSesion }),
        update: async ({ data }) => { cupoSesion = data.inscritosActivos; return {}; },
      },
    };
    prisma.$transaction = async callback => callback(tx);

    const repositorio = crearRepositorioDerechosDatosPrisma();
    const resultado = await repositorio.desactivarColaborador({
      colaboradorId: '607f1f77bcf86cd799439011',
      motivoBaja: 'Fin de contrato',
      desactivadoEn: new Date(),
    });

    assert.ok(resultado);
    assert.equal(inscripciones[0].estado, 'CANCELADA');
    assert.equal(inscripciones[1].estado, 'ACTIVA', 'la inscripción de una sesión pasada es historial');
    assert.equal(cupoSesion, 0);
  } finally {
    prisma.$transaction = originalTransaction;
  }
});
