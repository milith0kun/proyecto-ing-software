import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../src/lib/prisma.ts';
import { AVISO } from '../src/lib/aviso-privacidad.ts';
import {
  calcularResumenAsistencia,
  crearServicioAsistencia,
  ErrorAsistencia,
  FORMULA_ASISTENCIA,
} from '../src/lib/asistencia.ts';
import { crearRepositorioAsistenciaPrisma } from '../src/lib/repositorio-asistencia.ts';
import {
  manejarGetAsistenciaSesion,
  manejarPutAsistenciaSesion,
  manejarGetMiAsistencia,
  manejarGetResumenAdminAsistencia,
} from '../src/lib/controlador-asistencia.ts';

const ID_CAPACITADOR_A = '507f1f77bcf86cd799439011';
const ID_CAPACITADOR_B = '507f1f77bcf86cd799439012';
const ID_COLAB_USER_A = '507f1f77bcf86cd799439021';
const ID_COLAB_USER_B = '507f1f77bcf86cd799439022';
const ID_ADMIN = '507f1f77bcf86cd799439099';

const ID_SESION_1 = '607f1f77bcf86cd799439001';
const ID_SESION_2 = '607f1f77bcf86cd799439002';
const ID_SESION_CANCELADA = '607f1f77bcf86cd799439003';

const ID_INSC_A = '707f1f77bcf86cd799439001';
const ID_INSC_B = '707f1f77bcf86cd799439002';
const ID_INSC_CANCELADA = '707f1f77bcf86cd799439003';
const ID_INSC_OTRA_SESION = '707f1f77bcf86cd799439004';

function crearRepositorioAsistenciaEnMemoria() {
  const sesiones = [
    {
      id: ID_SESION_1,
      capacitacionTitulo: 'Seguridad de la Información',
      inicio: new Date('2026-12-20T14:00:00Z'),
      fin: new Date('2026-12-20T16:00:00Z'),
      modalidad: 'VIRTUAL',
      estado: 'PROGRAMADA',
      capacitadorId: ID_CAPACITADOR_A,
    },
    {
      id: ID_SESION_2,
      capacitacionTitulo: 'Cultura CGB',
      inicio: new Date('2026-12-21T14:00:00Z'),
      fin: new Date('2026-12-21T16:00:00Z'),
      modalidad: 'PRESENCIAL',
      estado: 'PROGRAMADA',
      capacitadorId: ID_CAPACITADOR_B,
    },
    {
      id: ID_SESION_CANCELADA,
      capacitacionTitulo: 'Sesión Cancelada',
      inicio: new Date('2026-12-19T14:00:00Z'),
      fin: new Date('2026-12-19T16:00:00Z'),
      modalidad: 'VIRTUAL',
      estado: 'CANCELADA',
      capacitadorId: ID_CAPACITADOR_A,
    },
  ];

  const inscripciones = [
    {
      id: ID_INSC_A,
      sesionId: ID_SESION_1,
      colaboradorId: '807f1f77bcf86cd799439001',
      usuarioId: ID_COLAB_USER_A,
      colaboradorNombre: 'Ana Torres',
      colaboradorEmail: 'ana@cgb.latam',
      estado: 'ACTIVA',
    },
    {
      id: ID_INSC_B,
      sesionId: ID_SESION_1,
      colaboradorId: '807f1f77bcf86cd799439002',
      usuarioId: ID_COLAB_USER_B,
      colaboradorNombre: 'Bruno Diaz',
      colaboradorEmail: 'bruno@cgb.latam',
      estado: 'ACTIVA',
    },
    {
      id: ID_INSC_CANCELADA,
      sesionId: ID_SESION_1,
      colaboradorId: '807f1f77bcf86cd799439003',
      usuarioId: '507f1f77bcf86cd799439023',
      colaboradorNombre: 'Carla Baja',
      colaboradorEmail: 'carla@cgb.latam',
      estado: 'CANCELADA',
    },
    {
      id: ID_INSC_OTRA_SESION,
      sesionId: ID_SESION_2,
      colaboradorId: '807f1f77bcf86cd799439002',
      usuarioId: ID_COLAB_USER_B,
      colaboradorNombre: 'Bruno Diaz',
      colaboradorEmail: 'bruno@cgb.latam',
      estado: 'ACTIVA',
    },
  ];

  const asistencias = new Map();

  return {
    sesiones,
    inscripciones,
    asistencias,

    async buscarSesionPorId(sesionId) {
      const s = sesiones.find(item => item.id === sesionId);
      return s ? structuredClone(s) : null;
    },

    async buscarInscripcionPorId(inscripcionId) {
      const ins = inscripciones.find(item => item.id === inscripcionId);
      if (!ins) return null;
      return {
        ...structuredClone(ins),
        asistencia: asistencias.has(ins.id) ? structuredClone(asistencias.get(ins.id)) : null,
      };
    },

    async guardarAsistencia({ inscripcionId, estado, registradoPorId, registradoEn, cambio }) {
      const previa = asistencias.get(inscripcionId);
      const historial = previa ? [...previa.historial] : [];
      if (cambio) historial.push(structuredClone(cambio));
      const registro = {
        id: `907f1f77bcf86cd7994390${inscripcionId.slice(-2)}`,
        inscripcionId,
        estado,
        registradoPorId,
        registradoEn,
        historial,
      };
      asistencias.set(inscripcionId, registro);
      return structuredClone(registro);
    },

    async listarInscritosConAsistencia(sesionId) {
      return inscripciones
        .filter(item => item.sesionId === sesionId)
        .map(item => ({
          ...structuredClone(item),
          asistencia: asistencias.has(item.id) ? structuredClone(asistencias.get(item.id)) : null,
        }));
    },

    async listarAsistenciaPorUsuario(usuarioId) {
      return inscripciones
        .filter(item => item.usuarioId === usuarioId && item.estado === 'ACTIVA')
        .map(item => {
          const sesion = sesiones.find(s => s.id === item.sesionId);
          const asis = asistencias.get(item.id) ?? null;
          return {
            inscripcionId: item.id,
            sesionId: item.sesionId,
            capacitacionTitulo: sesion?.capacitacionTitulo ?? 'Capacitación',
            inicio: sesion?.inicio ?? new Date(),
            fin: sesion?.fin ?? new Date(),
            modalidad: sesion?.modalidad ?? 'VIRTUAL',
            estadoSesion: sesion?.estado ?? 'PROGRAMADA',
            estadoAsistencia: asis?.estado ?? 'SIN_MARCAR',
            registradoEn: asis?.registradoEn ?? null,
          };
        });
    },

    async listarSesionesConAsistencias() {
      return sesiones.map(s => ({
        ...structuredClone(s),
        inscripciones: inscripciones
          .filter(i => i.sesionId === s.id)
          .map(i => ({
            ...structuredClone(i),
            asistencia: asistencias.has(i.id) ? structuredClone(asistencias.get(i.id)) : null,
          })),
      }));
    },
  };
}

function crearGuardias({ usuario = null } = {}) {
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
    async exigirCapacitador() {
      if (!usuario) {
        return {
          respuesta: new Response(JSON.stringify({ ok: false, error: 'Debes iniciar sesión' }), {
            status: 401,
            headers: { 'content-type': 'application/json' },
          }),
        };
      }
      if (usuario.role !== 'CAPACITADOR') {
        return {
          respuesta: new Response(JSON.stringify({ ok: false, error: 'No tienes permiso para esta acción' }), {
            status: 403,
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
      if (usuario.role !== 'ADMINISTRADOR') {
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

test('HU-019 CA-01 límites: rechaza 1 ms antes del inicio, acepta en el instante exacto y valida estados/inscripción', async () => {
  const repo = crearRepositorioAsistenciaEnMemoria();
  const servicio = crearServicioAsistencia(repo);
  const inicio = new Date('2026-12-20T14:00:00Z');

  // 1 ms antes del inicio -> 409
  await assert.rejects(
    () =>
      servicio.marcarAsistencia(
        ID_CAPACITADOR_A,
        ID_SESION_1,
        ID_INSC_A,
        'PRESENTE',
        new Date(inicio.getTime() - 1),
      ),
    err => err instanceof ErrorAsistencia && err.status === 409,
  );

  // Estado inválido -> 400
  await assert.rejects(
    () => servicio.marcarAsistencia(ID_CAPACITADOR_A, ID_SESION_1, ID_INSC_A, 'TARDANZA', inicio),
    err => err instanceof ErrorAsistencia && err.status === 400,
  );

  // Sesión cancelada -> 409
  await assert.rejects(
    () =>
      servicio.marcarAsistencia(
        ID_CAPACITADOR_A,
        ID_SESION_CANCELADA,
        ID_INSC_A,
        'PRESENTE',
        inicio,
      ),
    err => err instanceof ErrorAsistencia && err.status === 409,
  );

  // Inscrito cancelado -> 409
  await assert.rejects(
    () =>
      servicio.marcarAsistencia(
        ID_CAPACITADOR_A,
        ID_SESION_1,
        ID_INSC_CANCELADA,
        'PRESENTE',
        inicio,
      ),
    err => err instanceof ErrorAsistencia && err.status === 409,
  );

  // Instante exacto del inicio -> permitido
  const marcada = await servicio.marcarAsistencia(
    ID_CAPACITADOR_A,
    ID_SESION_1,
    ID_INSC_A,
    'PRESENTE',
    inicio,
  );
  assert.equal(marcada.estado, 'PRESENTE');
  assert.equal(marcada.registradoPorId, ID_CAPACITADOR_A);
  assert.equal(marcada.registradoEn.getTime(), inicio.getTime());
  assert.equal(marcada.historial.length, 0);
});

test('HU-019 CA-02: corregir asistencia conserva el valor anterior en el historial con fecha y autor', async () => {
  const repo = crearRepositorioAsistenciaEnMemoria();
  const servicio = crearServicioAsistencia(repo);
  const t1 = new Date('2026-12-20T14:05:00Z');
  const t2 = new Date('2026-12-20T14:20:00Z');
  const t3 = new Date('2026-12-20T14:30:00Z');

  await servicio.marcarAsistencia(ID_CAPACITADOR_A, ID_SESION_1, ID_INSC_A, 'AUSENTE', t1);
  const corregida = await servicio.marcarAsistencia(
    ID_CAPACITADOR_A,
    ID_SESION_1,
    ID_INSC_A,
    'PRESENTE',
    t2,
  );
  assert.equal(corregida.estado, 'PRESENTE');
  assert.equal(corregida.historial.length, 1);
  assert.equal(corregida.historial[0].estadoAnterior, 'AUSENTE');
  assert.equal(corregida.historial[0].estadoNuevo, 'PRESENTE');
  assert.equal(corregida.historial[0].registradoPorId, ID_CAPACITADOR_A);
  assert.equal(corregida.historial[0].fecha.getTime(), t2.getTime());

  // Repetir el mismo estado no duplica historial
  const repetida = await servicio.marcarAsistencia(
    ID_CAPACITADOR_A,
    ID_SESION_1,
    ID_INSC_A,
    'PRESENTE',
    t3,
  );
  assert.equal(repetida.historial.length, 1);
});

test('HU-019 CA-03: solo el capacitador asignado marca a inscritos de su sesión; otros reciben 401/403/404', async () => {
  const repo = crearRepositorioAsistenciaEnMemoria();
  const servicio = crearServicioAsistencia(repo);
  const crearPut = (sesionId, inscripcionId, estado) =>
    new NextRequest(`http://localhost:3000/api/sesiones/${sesionId}/asistencia`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ inscripcionId, estado }),
    });

  // 1. Anónimo -> 401
  const resAnon = await manejarPutAsistenciaSesion(
    crearPut(ID_SESION_1, ID_INSC_A, 'PRESENTE'),
    ID_SESION_1,
    servicio,
    crearGuardias({ usuario: null }),
  );
  assert.equal(resAnon.status, 401);

  // 2. Colaborador -> 403
  const resCol = await manejarPutAsistenciaSesion(
    crearPut(ID_SESION_1, ID_INSC_A, 'PRESENTE'),
    ID_SESION_1,
    servicio,
    crearGuardias({ usuario: { id: ID_COLAB_USER_A, role: 'COLABORADOR', email: 'ana@cgb.latam', name: 'Ana' } }),
  );
  assert.equal(resCol.status, 403);

  // 3. Administrador -> 403 (solo el capacitador marca; admin solo consulta)
  const resAdmin = await manejarPutAsistenciaSesion(
    crearPut(ID_SESION_1, ID_INSC_A, 'PRESENTE'),
    ID_SESION_1,
    servicio,
    crearGuardias({ usuario: { id: ID_ADMIN, role: 'ADMINISTRADOR', email: 'admin@cgb.latam', name: 'Admin' } }),
  );
  assert.equal(resAdmin.status, 403);

  // 4. Otro capacitador (B intentando marcar en sesión de A) -> 403
  const resOtroCap = await manejarPutAsistenciaSesion(
    crearPut(ID_SESION_1, ID_INSC_A, 'PRESENTE'),
    ID_SESION_1,
    servicio,
    crearGuardias({ usuario: { id: ID_CAPACITADOR_B, role: 'CAPACITADOR', email: 'capb@cgb.latam', name: 'Cap B' } }),
  );
  assert.equal(resOtroCap.status, 403);

  // 5. Capacitador A intentando marcar una inscripción de la sesión 2 -> 404
  const resOtraSes = await manejarPutAsistenciaSesion(
    crearPut(ID_SESION_1, ID_INSC_OTRA_SESION, 'PRESENTE'),
    ID_SESION_1,
    servicio,
    crearGuardias({ usuario: { id: ID_CAPACITADOR_A, role: 'CAPACITADOR', email: 'capa@cgb.latam', name: 'Cap A' } }),
  );
  assert.equal(resOtraSes.status, 404);
});

test('HU-019 CA-04: colaborador consulta solo Mi asistencia y nunca la de otra persona', async () => {
  const repo = crearRepositorioAsistenciaEnMemoria();
  const servicio = crearServicioAsistencia(repo);
  const ahora = new Date('2026-12-20T14:10:00Z');
  await servicio.marcarAsistencia(ID_CAPACITADOR_A, ID_SESION_1, ID_INSC_A, 'PRESENTE', ahora);
  await servicio.marcarAsistencia(ID_CAPACITADOR_A, ID_SESION_1, ID_INSC_B, 'AUSENTE', ahora);

  const ana = { id: ID_COLAB_USER_A, role: 'COLABORADOR', email: 'ana@cgb.latam', name: 'Ana' };

  // Ana intenta pasar ?usuarioId=Bruno -> 403
  const resAjeno = await manejarGetMiAsistencia(
    new NextRequest(`http://localhost:3000/api/colaborador/mi-asistencia?usuarioId=${ID_COLAB_USER_B}`),
    servicio,
    crearGuardias({ usuario: ana }),
  );
  assert.equal(resAjeno.status, 403);

  // Ana consulta su propia asistencia -> ve solo su sesión (1) y su estado PRESENTE
  const resPropia = await manejarGetMiAsistencia(
    new NextRequest('http://localhost:3000/api/colaborador/mi-asistencia'),
    servicio,
    crearGuardias({ usuario: ana }),
  );
  assert.equal(resPropia.status, 200);
  const cuerpo = await resPropia.json();
  assert.equal(cuerpo.datos.length, 1);
  assert.equal(cuerpo.datos[0].inscripcionId, ID_INSC_A);
  assert.equal(cuerpo.datos[0].estadoAsistencia, 'PRESENTE');
});

test('HU-019 CA-05: resumen del administrador calcula presentes, ausentes, justificados, porcentaje redondeado y fórmula visible', async () => {
  // Pruebas directas de redondeo y caso 0 inscritos
  assert.equal(calcularResumenAsistencia([]).porcentajeAsistencia, 0);
  assert.equal(calcularResumenAsistencia([]).formula, FORMULA_ASISTENCIA);
  assert.equal(
    calcularResumenAsistencia([
      { estado: 'ACTIVA', asistencia: { estado: 'PRESENTE' } },
      { estado: 'ACTIVA', asistencia: { estado: 'AUSENTE' } },
      { estado: 'ACTIVA', asistencia: { estado: 'JUSTIFICADO' } },
      { estado: 'CANCELADA', asistencia: null },
    ]).porcentajeAsistencia,
    33,
  );
  assert.equal(
    calcularResumenAsistencia([
      { estado: 'ACTIVA', asistencia: { estado: 'PRESENTE' } },
      { estado: 'ACTIVA', asistencia: { estado: 'PRESENTE' } },
      { estado: 'ACTIVA', asistencia: { estado: 'AUSENTE' } },
    ]).porcentajeAsistencia,
    67,
  );

  const repo = crearRepositorioAsistenciaEnMemoria();
  const servicio = crearServicioAsistencia(repo);
  const ahora = new Date('2026-12-20T14:10:00Z');
  await servicio.marcarAsistencia(ID_CAPACITADOR_A, ID_SESION_1, ID_INSC_A, 'PRESENTE', ahora);
  await servicio.marcarAsistencia(ID_CAPACITADOR_A, ID_SESION_1, ID_INSC_B, 'JUSTIFICADO', ahora);

  const admin = { id: ID_ADMIN, role: 'ADMINISTRADOR', email: 'admin@cgb.latam', name: 'Admin' };
  const colab = { id: ID_COLAB_USER_A, role: 'COLABORADOR', email: 'ana@cgb.latam', name: 'Ana' };

  // Colaborador no puede consultar resumen admin -> 403
  const resColab = await manejarGetResumenAdminAsistencia(
    new NextRequest('http://localhost:3000/api/admin/asistencia'),
    servicio,
    crearGuardias({ usuario: colab }),
  );
  assert.equal(resColab.status, 403);

  // Admin recibe resumen exacto: 1 presente / 2 inscritos activos = 50% (ignora inscripción cancelada)
  const resAdmin = await manejarGetResumenAdminAsistencia(
    new NextRequest('http://localhost:3000/api/admin/asistencia'),
    servicio,
    crearGuardias({ usuario: admin }),
  );
  assert.equal(resAdmin.status, 200);
  const cuerpo = await resAdmin.json();
  const s1 = cuerpo.datos.find(s => s.sesionId === ID_SESION_1);
  assert.equal(s1.inscritosActivos, 2);
  assert.equal(s1.presentes, 1);
  assert.equal(s1.ausentes, 0);
  assert.equal(s1.justificados, 1);
  assert.equal(s1.porcentajeAsistencia, 50);
  assert.equal(s1.formula, FORMULA_ASISTENCIA);

  // GET /api/sesiones/[id]/asistencia para admin también devuelve resumen de la sesión
  const resSesAdmin = await manejarGetAsistenciaSesion(
    new NextRequest(`http://localhost:3000/api/sesiones/${ID_SESION_1}/asistencia`),
    ID_SESION_1,
    servicio,
    crearGuardias({ usuario: admin }),
  );
  assert.equal(resSesAdmin.status, 200);
  const sesBody = await resSesAdmin.json();
  assert.equal(sesBody.resumen.porcentajeAsistencia, 50);
});

test('HU-019 CA-03 lectura de nómina: otro capacitador y colaborador reciben 403 sin filtrar nombres ni correos', async () => {
  const repo = crearRepositorioAsistenciaEnMemoria();
  const servicio = crearServicioAsistencia(repo);

  const otroCap = { id: ID_CAPACITADOR_B, role: 'CAPACITADOR', email: 'capb@cgb.latam', name: 'Cap B' };
  const colab = { id: ID_COLAB_USER_A, role: 'COLABORADOR', email: 'ana@cgb.latam', name: 'Ana' };

  const resOtroCap = await manejarGetAsistenciaSesion(
    new NextRequest(`http://localhost:3000/api/sesiones/${ID_SESION_1}/asistencia`),
    ID_SESION_1,
    servicio,
    crearGuardias({ usuario: otroCap }),
  );
  assert.equal(resOtroCap.status, 403);
  const textoOtroCap = await resOtroCap.text();
  assert.equal(textoOtroCap.includes('ana@cgb.latam'), false);
  assert.equal(textoOtroCap.includes('Ana Torres'), false);

  const resColab = await manejarGetAsistenciaSesion(
    new NextRequest(`http://localhost:3000/api/sesiones/${ID_SESION_1}/asistencia`),
    ID_SESION_1,
    servicio,
    crearGuardias({ usuario: colab }),
  );
  assert.equal(resColab.status, 403);
});

test('HU-019 CA-02 concurrencia: dos correcciones simultáneas conservan ambos cambios en el historial sin perder ninguno', async () => {
  const repo = crearRepositorioAsistenciaEnMemoria();
  const servicio = crearServicioAsistencia(repo);
  const t0 = new Date('2026-12-20T14:05:00Z');
  const t1 = new Date('2026-12-20T14:15:00Z');
  const t2 = new Date('2026-12-20T14:15:01Z');

  await servicio.marcarAsistencia(ID_CAPACITADOR_A, ID_SESION_1, ID_INSC_A, 'AUSENTE', t0);

  // Dos correcciones disparadas concurrentemente desde el mismo estado inicial AUSENTE
  await Promise.all([
    servicio.marcarAsistencia(ID_CAPACITADOR_A, ID_SESION_1, ID_INSC_A, 'PRESENTE', t1),
    servicio.marcarAsistencia(ID_CAPACITADOR_A, ID_SESION_1, ID_INSC_A, 'JUSTIFICADO', t2),
  ]);

  const final = await repo.buscarInscripcionPorId(ID_INSC_A);
  assert.equal(final.asistencia.historial.length, 2);
  const estadosNuevos = final.asistencia.historial.map(h => h.estadoNuevo).sort();
  assert.deepEqual(estadosNuevos, ['JUSTIFICADO', 'PRESENTE']);
});

test('HU-019 adaptador Prisma: filtra solo lo mío en CA-04, anexa historial con push atómico y aviso declara asistencia', async () => {
  const origColabFindUnique = prisma.colaborador.findUnique;
  const origInscFindMany = prisma.inscripcionSesion.findMany;
  const origAsisUpsert = prisma.asistenciaSesion.upsert;

  let whereColab = null;
  let whereInsc = null;
  let argsUpsert = null;

  prisma.colaborador.findUnique = async args => {
    whereColab = args.where;
    return args.where.userId === ID_COLAB_USER_A ? { id: 'col-ana-real' } : null;
  };
  prisma.inscripcionSesion.findMany = async args => {
    whereInsc = args.where;
    return [
      {
        id: ID_INSC_A,
        sesionId: ID_SESION_1,
        sesion: {
          inicio: new Date('2026-12-20T14:00:00Z'),
          fin: new Date('2026-12-20T16:00:00Z'),
          modalidad: 'VIRTUAL',
          estado: 'PROGRAMADA',
          capacitacion: { titulo: 'Seguridad' },
        },
        asistencia: { estado: 'PRESENTE', registradoEn: new Date('2026-12-20T14:05:00Z') },
      },
    ];
  };
  prisma.asistenciaSesion.upsert = async args => {
    argsUpsert = args;
    return {
      id: 'asis-real-1',
      inscripcionId: args.where.inscripcionId,
      estado: args.update.estado,
      registradoPorId: args.update.registradoPorId,
      registradoEn: args.update.registradoEn,
      historial: args.update.historial?.push ? [args.update.historial.push] : [],
    };
  };

  try {
    const repoPrisma = crearRepositorioAsistenciaPrisma();

    // 1. CA-04 filtro estricto por usuarioId -> colaboradorId
    const mia = await repoPrisma.listarAsistenciaPorUsuario(ID_COLAB_USER_A);
    assert.deepEqual(whereColab, { userId: ID_COLAB_USER_A });
    assert.deepEqual(whereInsc, { colaboradorId: 'col-ana-real', estado: 'ACTIVA' });
    assert.equal(mia.length, 1);
    assert.equal(mia[0].estadoAsistencia, 'PRESENTE');

    // 2. CA-02 push atómico de historial al corregir
    const cambio = {
      fecha: new Date('2026-12-20T14:20:00Z'),
      registradoPorId: ID_CAPACITADOR_A,
      estadoAnterior: 'AUSENTE',
      estadoNuevo: 'PRESENTE',
    };
    const guardada = await repoPrisma.guardarAsistencia({
      inscripcionId: ID_INSC_A,
      estado: 'PRESENTE',
      registradoPorId: ID_CAPACITADOR_A,
      registradoEn: cambio.fecha,
      cambio,
    });
    assert.deepEqual(argsUpsert.update.historial, { push: cambio });
    assert.equal(guardada.historial.length, 1);

    // 3. Aviso de privacidad declara asistencia y capacitadores
    const textoAviso = JSON.stringify(AVISO.secciones);
    assert.match(textoAviso, /asistencia/i);
    assert.match(textoAviso, /capacitadores/i);
  } finally {
    prisma.colaborador.findUnique = origColabFindUnique;
    prisma.inscripcionSesion.findMany = origInscFindMany;
    prisma.asistenciaSesion.upsert = origAsisUpsert;
  }
});
