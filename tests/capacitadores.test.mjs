import test from 'node:test';
import assert from 'node:assert/strict';
import { hash } from 'bcryptjs';
import { NextRequest } from 'next/server';
import { prisma } from '../src/lib/prisma.ts';
import {
  autenticar,
  crearToken,
  destinoPorRol,
  NOMBRE_COOKIE,
  puedeAccederRutaAdmin,
  puedeConsultarMiOnboarding,
  resolverSesion,
  verificarToken,
} from '../src/lib/autenticacion.ts';
import { proxy } from '../src/proxy.ts';
import { GET as consultarMiOnboardingHttp } from '../src/app/api/colaborador/mi-onboarding/route.ts';
import { POST as crearCapacitacionHttp } from '../src/app/api/capacitaciones/route.ts';
import { PUT as editarCapacitacionHttp } from '../src/app/api/capacitaciones/[id]/route.ts';
import { POST as publicarCapacitacionHttp } from '../src/app/api/capacitaciones/[id]/publicar/route.ts';
import { POST as programarSesionHttp } from '../src/app/api/sesiones/route.ts';
import { PUT as editarSesionHttp } from '../src/app/api/sesiones/[id]/route.ts';
import { POST as cancelarSesionHttp } from '../src/app/api/sesiones/[id]/cancelar/route.ts';
import { GET as consultarReportesHttp } from '../src/app/api/reportes/metres/route.ts';
import { POST as registrarColaboradorHttp } from '../src/app/api/colaboradores/route.ts';
import { repositorioCapacitadoresPrisma } from '../src/lib/repositorio-capacitadores.ts';
import { crearServicioSesiones } from '../src/lib/sesiones-capacitacion.ts';
import {
  detectarConflictoHorarioCapacitador,
  ErrorCapacitadores,
  seSolapanHorarios,
  validarAsignacionRolCapacitador,
} from '../src/lib/capacitadores.ts';
import {
  manejarAsignarRolCapacitadorHttp,
  manejarDesignarSesionHttp,
  manejarDetalleMiSesionHttp,
  manejarListarCapacitadoresHttp,
  manejarMisSesionesHttp,
} from '../src/lib/controlador-capacitadores.ts';

const SECRETO = 'secreto-pruebas-hu018-capacitadores-2026-minimo-32b';
const CLAVE = 'ClaveSegura2026!';
const HASH_CLAVE = await hash(CLAVE, 10);

function crearRepositorioMemoria() {
  const cuentas = new Map([
    [
      '507f1f77bcf86cd799439021',
      {
        id: '507f1f77bcf86cd799439021',
        email: 'admin@cgb.latam',
        name: 'Admin CGB',
        role: 'ADMINISTRADOR',
        activo: true,
        passwordHash: HASH_CLAVE,
      },
    ],
    [
      '507f1f77bcf86cd799439022',
      {
        id: '507f1f77bcf86cd799439022',
        email: 'carla@cgb.latam',
        name: 'Carla Quispe',
        role: 'COLABORADOR',
        activo: true,
        passwordHash: HASH_CLAVE,
      },
    ],
    [
      '507f1f77bcf86cd799439023',
      {
        id: '507f1f77bcf86cd799439023',
        email: 'marco@cgb.latam',
        name: 'Marco Salas',
        role: 'CAPACITADOR',
        activo: true,
        passwordHash: HASH_CLAVE,
      },
    ],
    [
      '507f1f77bcf86cd799439024',
      {
        id: '507f1f77bcf86cd799439024',
        email: 'inactivo@cgb.latam',
        name: 'Cuenta Pendiente',
        role: 'COLABORADOR',
        activo: false,
        passwordHash: null,
      },
    ],
  ]);

  const sesionesCapacitacion = new Map([
    [
      'ses_001',
      {
        id: 'ses_001',
        capacitacionId: 'cap_001',
        capacitacionTitulo: 'Seguridad e Inducción GEOMINA',
        estado: 'PROGRAMADA',
        inicio: new Date('2026-12-28T14:00:00.000Z'),
        fin: new Date('2026-12-28T16:00:00.000Z'),
        modalidad: 'VIRTUAL',
        lugarOEnlace: 'https://meet.cgb.latam/geomina',
        capacitadorId: '507f1f77bcf86cd799439023',
        capacitadorNombre: 'Marco Salas',
        inscritosActivos: [
          {
            nombre: 'Carla Quispe',
            email: 'carla@cgb.latam',
            dni: '99999999',
            passwordHash: 'no-exponer',
          },
        ],
      },
    ],
    [
      'ses_002',
      {
        id: 'ses_002',
        capacitacionId: 'cap_002',
        capacitacionTitulo: 'Protocolo Clínico BIOMEDIC',
        estado: 'PROGRAMADA',
        inicio: new Date('2026-12-28T15:00:00.000Z'),
        fin: new Date('2026-12-28T17:00:00.000Z'),
        modalidad: 'PRESENCIAL',
        lugarOEnlace: 'Sala Cusco A',
        capacitadorId: null,
        capacitadorNombre: null,
        inscritosActivos: [],
      },
    ],
    [
      'ses_003',
      {
        id: 'ses_003',
        capacitacionId: 'cap_003',
        capacitacionTitulo: 'Gestión Documental CIIP',
        estado: 'PROGRAMADA',
        inicio: new Date('2026-12-28T16:00:00.000Z'),
        fin: new Date('2026-12-28T18:00:00.000Z'),
        modalidad: 'VIRTUAL',
        lugarOEnlace: 'https://meet.cgb.latam/ciip',
        capacitadorId: null,
        capacitadorNombre: null,
        inscritosActivos: [],
      },
    ],
    [
      'ses_cancelada',
      {
        id: 'ses_cancelada',
        capacitacionId: 'cap_004',
        capacitacionTitulo: 'Sesión Cancelada',
        estado: 'CANCELADA',
        inicio: new Date('2026-12-28T16:30:00.000Z'),
        fin: new Date('2026-12-28T17:30:00.000Z'),
        modalidad: 'VIRTUAL',
        lugarOEnlace: 'https://meet.cgb.latam/cancelada',
        capacitadorId: '507f1f77bcf86cd799439023',
        capacitadorNombre: 'Marco Salas',
        inscritosActivos: [],
      },
    ],
  ]);

  const repo = {
    async listarCuentasInternas() {
      return [...cuentas.values()].map(({ id, email, name, role, activo }) => ({
        id,
        email,
        name,
        role,
        activo,
      }));
    },
    async buscarCuentaPorId(id) {
      const c = cuentas.get(id);
      if (!c) return null;
      return { id: c.id, email: c.email, name: c.name, role: c.role, activo: c.activo };
    },
    async actualizarRolCuenta(id, rol) {
      const c = cuentas.get(id);
      if (!c) throw new Error('Cuenta inexistente');
      const actualizada = { ...c, role: rol };
      cuentas.set(id, actualizada);
      return {
        id: actualizada.id,
        email: actualizada.email,
        name: actualizada.name,
        role: actualizada.role,
        activo: actualizada.activo,
      };
    },
    async buscarSesionPorId(sesionId) {
      const s = sesionesCapacitacion.get(sesionId);
      return s ? { ...s } : null;
    },
    async listarSesionesPorCapacitador(capacitadorId) {
      return [...sesionesCapacitacion.values()]
        .filter((s) => s.capacitadorId === capacitadorId)
        .map((s) => ({ ...s }));
    },
    async asignarCapacitadorASesion(sesionId, capacitadorId) {
      const s = sesionesCapacitacion.get(sesionId);
      const cap = cuentas.get(capacitadorId);
      if (!s) throw new Error('Sesión inexistente');
      const actualizada = {
        ...s,
        capacitadorId,
        capacitadorNombre: cap?.name ?? cap?.email ?? null,
      };
      sesionesCapacitacion.set(sesionId, actualizada);
      return { ...actualizada };
    },
  };

  return { cuentas, sesionesCapacitacion, repo };
}

function crearReq(url, { method = 'GET', token = '', body, headers = {} } = {}) {
  const cabeceras = new Headers(headers);
  if (token) cabeceras.set('cookie', `${NOMBRE_COOKIE}=${token}`);
  if (method !== 'GET' && !cabeceras.has('origin')) {
    cabeceras.set('origin', 'http://localhost:3000');
  }
  if (body !== undefined) {
    cabeceras.set('content-type', 'application/json');
  }
  return new NextRequest(url, {
    method,
    headers: cabeceras,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

test('HU-018 (CGB-91): Registrar capacitadores con cuenta y asignarlos a sesiones', async (t) => {
  let findAvisoOriginal;
  t.beforeEach(() => {
    findAvisoOriginal = prisma.aceptacionAviso.findUnique;
    prisma.aceptacionAviso.findUnique = async () => ({ id: 'aviso_aceptado_hu018' });
  });
  t.afterEach(() => {
    prisma.aceptacionAviso.findUnique = findAvisoOriginal;
  });

  await t.test('HU-018 CA-01: administrador asigna rol CAPACITADOR a cuenta activa; conserva Mi Onboarding y acceso a Mis sesiones', async () => {
    const { cuentas, repo } = crearRepositorioMemoria();
    process.env.AUTH_SECRET = SECRETO;

    const admin = cuentas.get('507f1f77bcf86cd799439021');
    const tokenAdmin = await crearToken(admin, 'sid_admin_hu18', SECRETO);

    const findSesionOriginal = prisma.sesion.findUnique;
    const findUserOriginal = prisma.user.findUnique;
    const findInscripcionOriginal = prisma.inscripcionSesion.findMany;
    try {
      const mapaSesionesAuth = new Map([
        ['sid_admin_hu18', '507f1f77bcf86cd799439021'],
        ['sid_carla_hu18', '507f1f77bcf86cd799439022'],
      ]);
      prisma.sesion.findUnique = async ({ where }) => {
        const uid = mapaSesionesAuth.get(where.id);
        if (!uid) return null;
        return {
          usuarioId: uid,
          expiraEn: new Date(Date.now() + 60_000),
          usuario: cuentas.get(uid),
        };
      };
      prisma.user.findUnique = async ({ where }) => {
        const c = cuentas.get(where.id);
        if (!c) return null;
        return {
          ...c,
          colaborador: {
            rutaOnboarding: {
              id: 'ruta_01',
              nombre: 'Ruta General',
              pasos: [],
            },
          },
          progresos: [],
        };
      };
      prisma.inscripcionSesion.findMany = async () => [];

      // Admin asigna rol CAPACITADOR a Carla (cuenta activa)
      const resRol = await manejarAsignarRolCapacitadorHttp(
        crearReq('http://localhost:3000/api/capacitadores/507f1f77bcf86cd799439022/rol', {
          method: 'PATCH',
          token: tokenAdmin,
          body: { rol: 'CAPACITADOR' },
        }),
        '507f1f77bcf86cd799439022',
        { repositorio: repo },
      );
      assert.equal(resRol.status, 200);
      const cuerpoRol = await resRol.json();
      assert.equal(cuerpoRol.ok, true);
      assert.equal(cuerpoRol.cuenta.role, 'CAPACITADOR');

      // Autenticación, JWT y resolverSesion aceptan CAPACITADOR
      const carlaActualizada = cuentas.get('507f1f77bcf86cd799439022');
      const sesionLogin = await autenticar(
        { correo: carlaActualizada.email, contrasena: CLAVE },
        async () => carlaActualizada,
      );
      assert.equal(sesionLogin.role, 'CAPACITADOR');
      assert.equal(destinoPorRol(sesionLogin.role), '/colaborador');
      assert.equal(puedeConsultarMiOnboarding('CAPACITADOR'), true);

      const tokenCarla = await crearToken(carlaActualizada, 'sid_carla_hu18', SECRETO);
      assert.equal((await verificarToken(tokenCarla, SECRETO))?.rol, 'CAPACITADOR');
      const resuelta = await resolverSesion(tokenCarla, SECRETO, async (sid) =>
        prisma.sesion.findUnique({ where: { id: sid } }),
      );
      assert.equal(resuelta?.role, 'CAPACITADOR');

      // Conserva acceso a Mi Onboarding (200)
      const resOnboarding = await consultarMiOnboardingHttp(
        crearReq('http://localhost:3000/api/colaborador/mi-onboarding', { token: tokenCarla }),
      );
      assert.equal(resOnboarding.status, 200);
      assert.equal((await resOnboarding.json()).ok, true);

      // Y obtiene acceso a Mis sesiones (200)
      const resMisSesiones = await manejarMisSesionesHttp(
        crearReq('http://localhost:3000/api/colaborador/mis-sesiones', { token: tokenCarla }),
        { repositorio: repo },
      );
      assert.equal(resMisSesiones.status, 200);

      // Rechaza asignar rol CAPACITADOR a cuenta inactiva (400), inexistente (404) o administradora (409)
      const resInactiva = await manejarAsignarRolCapacitadorHttp(
        crearReq('http://localhost:3000/api/capacitadores/507f1f77bcf86cd799439024/rol', {
          method: 'PATCH',
          token: tokenAdmin,
          body: { rol: 'CAPACITADOR' },
        }),
        '507f1f77bcf86cd799439024',
        { repositorio: repo },
      );
      assert.equal(resInactiva.status, 400);

      const resInexistente = await manejarAsignarRolCapacitadorHttp(
        crearReq('http://localhost:3000/api/capacitadores/507f1f77bcf86cd799439099/rol', {
          method: 'PATCH',
          token: tokenAdmin,
          body: { rol: 'CAPACITADOR' },
        }),
        '507f1f77bcf86cd799439099',
        { repositorio: repo },
      );
      assert.equal(resInexistente.status, 404);

      const resAdmin = await manejarAsignarRolCapacitadorHttp(
        crearReq('http://localhost:3000/api/capacitadores/507f1f77bcf86cd799439021/rol', {
          method: 'PATCH',
          token: tokenAdmin,
          body: { rol: 'CAPACITADOR' },
        }),
        '507f1f77bcf86cd799439021',
        { repositorio: repo },
      );
      assert.equal(resAdmin.status, 409);
    } finally {
      prisma.sesion.findUnique = findSesionOriginal;
      prisma.user.findUnique = findUserOriginal;
      prisma.inscripcionSesion.findMany = findInscripcionOriginal;
    }
  });

  await t.test('HU-018 CA-02: asigna capacitador a sesión PROGRAMADA y rechaza con 409 indicando la sesión en conflicto si se solapa', async () => {
    const { cuentas, repo } = crearRepositorioMemoria();
    process.env.AUTH_SECRET = SECRETO;
    const admin = cuentas.get('507f1f77bcf86cd799439021');
    const tokenAdmin = await crearToken(admin, 'sid_admin_ca02', SECRETO);

    const findSesionOriginal = prisma.sesion.findUnique;
    try {
      prisma.sesion.findUnique = async () => ({
        usuarioId: admin.id,
        expiraEn: new Date(Date.now() + 60_000),
        usuario: admin,
      });

      // ses_002 (15:00–17:00) se solapa con ses_001 (14:00–16:00) de Marco -> 409 + sesionConflicto
      const resSolape = await manejarDesignarSesionHttp(
        crearReq('http://localhost:3000/api/capacitadores/sesiones/ses_002', {
          method: 'PUT',
          token: tokenAdmin,
          body: { capacitadorId: '507f1f77bcf86cd799439023' },
        }),
        'ses_002',
        { repositorio: repo },
      );
      assert.equal(resSolape.status, 409);
      const datosSolape = await resSolape.json();
      assert.equal(datosSolape.ok, false);
      assert.equal(datosSolape.sesionConflicto.id, 'ses_001');
      assert.equal(datosSolape.sesionConflicto.capacitacionTitulo, 'Seguridad e Inducción GEOMINA');

      // ses_003 (16:00–18:00) empieza justo cuando termina ses_001 (16:00) y solo coincide con ses_cancelada -> 200 OK
      const resValida = await manejarDesignarSesionHttp(
        crearReq('http://localhost:3000/api/capacitadores/sesiones/ses_003', {
          method: 'PUT',
          token: tokenAdmin,
          body: { capacitadorId: '507f1f77bcf86cd799439023' },
        }),
        'ses_003',
        { repositorio: repo },
      );
      assert.equal(resValida.status, 200);
      const datosValida = await resValida.json();
      assert.equal(datosValida.sesion.capacitadorId, '507f1f77bcf86cd799439023');
      assert.equal(datosValida.sesion.capacitadorNombre, 'Marco Salas');

      // Rechaza asignar en sesión CANCELADA (409) o cuenta sin rol CAPACITADOR (400)
      const resCancelada = await manejarDesignarSesionHttp(
        crearReq('http://localhost:3000/api/capacitadores/sesiones/ses_cancelada', {
          method: 'PUT',
          token: tokenAdmin,
          body: { capacitadorId: '507f1f77bcf86cd799439023' },
        }),
        'ses_cancelada',
        { repositorio: repo },
      );
      assert.equal(resCancelada.status, 409);

      const resNoCapacitador = await manejarDesignarSesionHttp(
        crearReq('http://localhost:3000/api/capacitadores/sesiones/ses_002', {
          method: 'PUT',
          token: tokenAdmin,
          body: { capacitadorId: '507f1f77bcf86cd799439022' },
        }),
        'ses_002',
        { repositorio: repo },
      );
      assert.equal(resNoCapacitador.status, 400);
    } finally {
      prisma.sesion.findUnique = findSesionOriginal;
    }
  });

  await t.test('HU-018 CA-03: Mis sesiones devuelve solo las sesiones del capacitador con inscritos mínimos (nombre y correo) y 403 en sesiones ajenas', async () => {
    const { cuentas, repo } = crearRepositorioMemoria();
    process.env.AUTH_SECRET = SECRETO;
    const marco = cuentas.get('507f1f77bcf86cd799439023');
    const tokenMarco = await crearToken(marco, 'sid_marco_ca03', SECRETO);

    const findSesionOriginal = prisma.sesion.findUnique;
    try {
      prisma.sesion.findUnique = async () => ({
        usuarioId: marco.id,
        expiraEn: new Date(Date.now() + 60_000),
        usuario: marco,
      });

      const resLista = await manejarMisSesionesHttp(
        crearReq('http://localhost:3000/api/colaborador/mis-sesiones', { token: tokenMarco }),
        { repositorio: repo },
      );
      assert.equal(resLista.status, 200);
      const cuerpo = await resLista.json();
      assert.equal(cuerpo.ok, true);
      assert.ok(cuerpo.sesiones.every((s) => s.capacitadorId === marco.id));
      assert.equal(cuerpo.sesiones.some((s) => s.id === 'ses_002'), false);

      // RNF-007: solo nombre y correo en inscritos (sin DNI ni hashes)
      const ses001 = cuerpo.sesiones.find((s) => s.id === 'ses_001');
      assert.deepEqual(ses001.inscritos, [{ nombre: 'Carla Quispe', email: 'carla@cgb.latam' }]);

      // Consultar sesión propia -> 200
      const resPropia = await manejarDetalleMiSesionHttp(
        crearReq('http://localhost:3000/api/colaborador/mis-sesiones/ses_001', { token: tokenMarco }),
        'ses_001',
        { repositorio: repo },
      );
      assert.equal(resPropia.status, 200);

      // Consultar otra sesión no asignada a Marco -> 403
      const resAjena = await manejarDetalleMiSesionHttp(
        crearReq('http://localhost:3000/api/colaborador/mis-sesiones/ses_002', { token: tokenMarco }),
        'ses_002',
        { repositorio: repo },
      );
      assert.equal(resAjena.status, 403);
    } finally {
      prisma.sesion.findUnique = findSesionOriginal;
    }
  });

  await t.test('HU-018 CA-04: mínimo privilegio — un capacitador recibe 403 al entrar a /admin o invocar rutas de administración', async () => {
    const { cuentas, repo } = crearRepositorioMemoria();
    process.env.AUTH_SECRET = SECRETO;
    const marco = cuentas.get('507f1f77bcf86cd799439023');
    const tokenMarco = await crearToken(marco, 'sid_marco_ca04', SECRETO);

    assert.equal(puedeAccederRutaAdmin('CAPACITADOR', '/admin/capacitaciones'), false);

    // Entrar a /admin y /admin/capacitaciones vía proxy devuelve 403
    const resProxyAdmin = await proxy(
      crearReq('http://localhost:3000/admin', { token: tokenMarco }),
    );
    assert.equal(resProxyAdmin.status, 403);

    const resProxyCap = await proxy(
      crearReq('http://localhost:3000/admin/capacitaciones', { token: tokenMarco }),
    );
    assert.equal(resProxyCap.status, 403);

    const findSesionOriginal = prisma.sesion.findUnique;
    try {
      prisma.sesion.findUnique = async () => ({
        usuarioId: marco.id,
        expiraEn: new Date(Date.now() + 60_000),
        usuario: marco,
      });

      // Crear, editar y publicar capacitación -> 403
      const resCrearCap = await crearCapacitacionHttp(
        crearReq('http://localhost:3000/api/capacitaciones', {
          method: 'POST',
          token: tokenMarco,
          body: { titulo: 'Intento no autorizado', descripcion: 'Descripción larga de prueba' },
        }),
      );
      assert.equal(resCrearCap.status, 403);

      const resEditarCap = await editarCapacitacionHttp(
        crearReq('http://localhost:3000/api/capacitaciones/507f1f77bcf86cd799439011', {
          method: 'PUT',
          token: tokenMarco,
          body: { titulo: 'Edición bloqueada' },
        }),
        { params: Promise.resolve({ id: '507f1f77bcf86cd799439011' }) },
      );
      assert.equal(resEditarCap.status, 403);

      const resPublicarCap = await publicarCapacitacionHttp(
        crearReq('http://localhost:3000/api/capacitaciones/507f1f77bcf86cd799439011/publicar', {
          method: 'POST',
          token: tokenMarco,
        }),
        { params: Promise.resolve({ id: '507f1f77bcf86cd799439011' }) },
      );
      assert.equal(resPublicarCap.status, 403);

      // Programar sesiones -> 403
      const resProgramarSesion = await programarSesionHttp(
        crearReq('http://localhost:3000/api/sesiones', {
          method: 'POST',
          token: tokenMarco,
          body: {
            capacitacionId: '507f1f77bcf86cd799439011',
            fecha: '2099-05-10',
            horaInicio: '09:00',
            horaFin: '11:00',
            modalidad: 'PRESENCIAL',
            lugar: 'Aula 1',
            cupo: 10,
          },
        }),
      );
      assert.equal(resProgramarSesion.status, 403);

      // Registrar colaborador -> 403
      const resCrearColab = await registrarColaboradorHttp(
        crearReq('http://localhost:3000/api/colaboradores', {
          method: 'POST',
          token: tokenMarco,
          body: { nombre: 'Nuevo', email: 'nuevo@cgb.latam', puestoId: '507f1f77bcf86cd799439011' },
        }),
      );
      assert.equal(resCrearColab.status, 403);

      // Administrar capacitadores o asignar sesiones -> 403
      const resListarCap = await manejarListarCapacitadoresHttp(
        crearReq('http://localhost:3000/api/capacitadores', { token: tokenMarco }),
        { repositorio: repo },
      );
      assert.equal(resListarCap.status, 403);

      const resDesignar = await manejarDesignarSesionHttp(
        crearReq('http://localhost:3000/api/capacitadores/sesiones/ses_002', {
          method: 'PUT',
          token: tokenMarco,
          body: { capacitadorId: marco.id },
        }),
        'ses_002',
        { repositorio: repo },
      );
      assert.equal(resDesignar.status, 403);
    } finally {
      prisma.sesion.findUnique = findSesionOriginal;
    }
  });

  await t.test('HU-018 CA-05 y PRU-05: sin regresión en ADMINISTRADOR y COLABORADOR (tabla de decisión rol × recurso)', async () => {
    const { cuentas, repo } = crearRepositorioMemoria();
    process.env.AUTH_SECRET = SECRETO;

    const admin = cuentas.get('507f1f77bcf86cd799439021');
    const colab = cuentas.get('507f1f77bcf86cd799439022');
    const cap = cuentas.get('507f1f77bcf86cd799439023');

    const tokenAdmin = await crearToken(admin, 'sid_adm_ca05', SECRETO);
    const tokenColab = await crearToken(colab, 'sid_col_ca05', SECRETO);
    const tokenCap = await crearToken(cap, 'sid_cap_ca05', SECRETO);

    // COLABORADOR en /admin sigue redirigiendo a /colaborador como en HU-001; ADMINISTRADOR pasa
    const proxyColab = await proxy(crearReq('http://localhost:3000/admin/capacitaciones', { token: tokenColab }));
    assert.equal(proxyColab.status, 307);
    assert.equal(new URL(proxyColab.headers.get('location')).pathname, '/colaborador');

    const proxyAdmin = await proxy(crearReq('http://localhost:3000/admin/capacitaciones', { token: tokenAdmin }));
    assert.equal(proxyAdmin.status, 200);

    // Tabla de decisión para /api/colaborador/mis-sesiones y /api/capacitadores
    const findSesionOriginal = prisma.sesion.findUnique;
    try {
      const mapa = new Map([
        ['sid_adm_ca05', admin],
        ['sid_col_ca05', colab],
        ['sid_cap_ca05', cap],
      ]);
      prisma.sesion.findUnique = async ({ where }) => {
        const u = mapa.get(where.id);
        return u ? { usuarioId: u.id, expiraEn: new Date(Date.now() + 60_000), usuario: u } : null;
      };

      const tablaMisSesiones = [
        ['', 401],
        [tokenColab, 403],
        [tokenAdmin, 403],
        [tokenCap, 200],
      ];
      for (const [tok, esperado] of tablaMisSesiones) {
        const r = await manejarMisSesionesHttp(
          crearReq('http://localhost:3000/api/colaborador/mis-sesiones', { token: tok }),
          { repositorio: repo },
        );
        assert.equal(r.status, esperado);
      }

      const tablaAdminCapacitadores = [
        ['', 401],
        [tokenColab, 403],
        [tokenCap, 403],
        [tokenAdmin, 200],
      ];
      for (const [tok, esperado] of tablaAdminCapacitadores) {
        const r = await manejarListarCapacitadoresHttp(
          crearReq('http://localhost:3000/api/capacitadores', { token: tok }),
          { repositorio: repo },
        );
        assert.equal(r.status, esperado);
      }
    } finally {
      prisma.sesion.findUnique = findSesionOriginal;
    }
  });

  await t.test('HU-018 PRU-04: valores límite al milisegundo en solapamiento de horarios [inicio, fin)', () => {
    const baseInicio = new Date('2026-12-28T14:00:00.000Z');
    const baseFin = new Date('2026-12-28T16:00:00.000Z');

    // Exactamente contiguas al milisegundo (finA === inicioB o finB === inicioA): NO se solapan
    assert.equal(
      seSolapanHorarios(baseInicio, baseFin, new Date('2026-12-28T16:00:00.000Z'), new Date('2026-12-28T18:00:00.000Z')),
      false,
    );
    assert.equal(
      seSolapanHorarios(baseInicio, baseFin, new Date('2026-12-28T12:00:00.000Z'), new Date('2026-12-28T14:00:00.000Z')),
      false,
    );

    // 1 milisegundo de intersección: SÍ se solapan
    assert.equal(
      seSolapanHorarios(baseInicio, baseFin, new Date('2026-12-28T15:59:59.999Z'), new Date('2026-12-28T18:00:00.000Z')),
      true,
    );
    assert.equal(
      seSolapanHorarios(baseInicio, baseFin, new Date('2026-12-28T12:00:00.000Z'), new Date('2026-12-28T14:00:00.001Z')),
      true,
    );

    // La misma sesión consigo misma al reasignar no genera falso conflicto
    const sesion = {
      id: 'ses_misma',
      capacitacionId: 'cap_1',
      capacitacionTitulo: 'Curso 1',
      estado: 'PROGRAMADA',
      inicio: baseInicio,
      fin: baseFin,
      capacitadorId: 'cap_usr',
    };
    assert.equal(detectarConflictoHorarioCapacitador(sesion, [sesion]), null);

    // Validación pura de rol
    assert.throws(() => validarAsignacionRolCapacitador(null, 'CAPACITADOR'), (e) => e instanceof ErrorCapacitadores && e.status === 404);
  });

  await t.test('HU-018 ARQ-14: integración con SesionCapacitacion detecta edición concurrente (409) y rechaza origen externo (403)', async () => {
    const { cuentas } = crearRepositorioMemoria();
    process.env.AUTH_SECRET = SECRETO;
    const admin = cuentas.get('507f1f77bcf86cd799439021');
    const marco = cuentas.get('507f1f77bcf86cd799439023');
    const tokenAdmin = await crearToken(admin, 'sid_adm_arq14', SECRETO);

    const origSesion = prisma.sesion.findUnique;
    const origUserFind = prisma.user.findUnique;
    const origCapSesionFind = prisma.sesionCapacitacion.findUnique;
    const origCapSesionMany = prisma.sesionCapacitacion.findMany;
    const origCapSesionUpdate = prisma.sesionCapacitacion.updateMany;
    const origInscripcionMany = prisma.inscripcionSesion.findMany;
    try {
      prisma.sesion.findUnique = async () => ({
        usuarioId: admin.id,
        expiraEn: new Date(Date.now() + 60_000),
        usuario: admin,
      });
      prisma.user.findUnique = async ({ where }) => cuentas.get(where.id) ?? null;

      const sesionId = '507f1f77bcf86cd799439088';
      const leidoEn = new Date('2026-12-22T15:00:00.000Z');
      prisma.sesionCapacitacion.findUnique = async ({ where }) =>
        where.id === sesionId
          ? {
              id: sesionId,
              capacitacionId: '507f1f77bcf86cd799439011',
              estado: 'PROGRAMADA',
              inicio: new Date('2099-06-10T14:00:00.000Z'),
              fin: new Date('2099-06-10T16:00:00.000Z'),
              modalidad: 'VIRTUAL',
              lugar: null,
              enlace: 'https://meet.cgb.latam/sala',
              capacitadorId: null,
              updatedAt: leidoEn,
              capacitacion: { titulo: 'Inducción Corporativa' },
              capacitador: null,
            }
          : null;
      prisma.sesionCapacitacion.findMany = async () => [];
      prisma.inscripcionSesion.findMany = async () => [];

      // Origen externo en mutación -> 403
      const resOrigenAjeno = await manejarDesignarSesionHttp(
        crearReq(`http://localhost:3000/api/capacitadores/sesiones/${sesionId}`, {
          method: 'PUT',
          token: tokenAdmin,
          headers: { origin: 'https://atacante.example' },
          body: { capacitadorId: marco.id },
        }),
        sesionId,
        { repositorio: repositorioCapacitadoresPrisma },
      );
      assert.equal(resOrigenAjeno.status, 403);

      // Si otro proceso alteró la sesión entre lectura y escritura (count === 0) -> 409
      prisma.sesionCapacitacion.updateMany = async () => ({ count: 0 });
      const resConcurrente = await manejarDesignarSesionHttp(
        crearReq(`http://localhost:3000/api/capacitadores/sesiones/${sesionId}`, {
          method: 'PUT',
          token: tokenAdmin,
          body: { capacitadorId: marco.id },
        }),
        sesionId,
        { repositorio: repositorioCapacitadoresPrisma },
      );
      assert.equal(resConcurrente.status, 409);

      // Con count === 1 persiste y devuelve el responsable asignado (200)
      prisma.sesionCapacitacion.updateMany = async ({ where, data }) => {
        assert.equal(where.id, sesionId);
        assert.equal(where.updatedAt.getTime(), leidoEn.getTime());
        assert.equal(data.capacitadorId, marco.id);
        prisma.sesionCapacitacion.findUnique = async () => ({
          id: sesionId,
          capacitacionId: '507f1f77bcf86cd799439011',
          estado: 'PROGRAMADA',
          inicio: new Date('2099-06-10T14:00:00.000Z'),
          fin: new Date('2099-06-10T16:00:00.000Z'),
          modalidad: 'VIRTUAL',
          lugar: null,
          enlace: 'https://meet.cgb.latam/sala',
          capacitadorId: marco.id,
          updatedAt: new Date(leidoEn.getTime() + 1),
          capacitacion: { titulo: 'Inducción Corporativa' },
          capacitador: { id: marco.id, name: marco.name, email: marco.email },
        });
        return { count: 1 };
      };

      const resOk = await manejarDesignarSesionHttp(
        crearReq(`http://localhost:3000/api/capacitadores/sesiones/${sesionId}`, {
          method: 'PUT',
          token: tokenAdmin,
          body: { capacitadorId: marco.id },
        }),
        sesionId,
        { repositorio: repositorioCapacitadoresPrisma },
      );
      assert.equal(resOk.status, 200);
      const datosOk = await resOk.json();
      assert.equal(datosOk.sesion.capacitadorId, marco.id);
      assert.equal(datosOk.sesion.capacitadorNombre, marco.name);
    } finally {
      prisma.sesion.findUnique = origSesion;
      prisma.user.findUnique = origUserFind;
      prisma.sesionCapacitacion.findUnique = origCapSesionFind;
      prisma.sesionCapacitacion.findMany = origCapSesionMany;
      prisma.sesionCapacitacion.updateMany = origCapSesionUpdate;
      prisma.inscripcionSesion.findMany = origInscripcionMany;
    }
  });

  await t.test('HU-018 CA-01/CA-02/CA-03/CA-04: revocación segura, filtros de listado, no-ops, orden cronológico, 404/400/503 y rutas admin extra', async () => {
    const { cuentas, sesionesCapacitacion, repo } = crearRepositorioMemoria();
    process.env.AUTH_SECRET = SECRETO;

    // Agregar un CAPACITADOR inactivo para asegurar que no aparezca en capacitadoresActivos ni pueda asignarse
    cuentas.set('507f1f77bcf86cd799439025', {
      id: '507f1f77bcf86cd799439025',
      email: 'cap.inactivo@cgb.latam',
      name: 'Capacitador Inactivo',
      role: 'CAPACITADOR',
      activo: false,
      passwordHash: HASH_CLAVE,
    });

    // Insertar una sesión anterior en el tiempo DESPUÉS en el Map para verificar que filtrarMisSesionesCapacitador ordena por inicio ascendente
    sesionesCapacitacion.set('ses_temprana', {
      id: 'ses_temprana',
      capacitacionId: 'cap_000',
      capacitacionTitulo: 'Sesión Temprana',
      estado: 'PROGRAMADA',
      inicio: new Date('2026-12-27T09:00:00.000Z'),
      fin: new Date('2026-12-27T10:00:00.000Z'),
      modalidad: 'VIRTUAL',
      lugarOEnlace: 'https://meet.cgb.latam/temprana',
      capacitadorId: '507f1f77bcf86cd799439023',
      capacitadorNombre: 'Marco Salas',
      inscritosActivos: [],
    });

    const admin = cuentas.get('507f1f77bcf86cd799439021');
    const marco = cuentas.get('507f1f77bcf86cd799439023');
    const tokenAdmin = await crearToken(admin, 'sid_adm_mut', SECRETO);
    const tokenMarco = await crearToken(marco, 'sid_mar_mut', SECRETO);

    let escriturasRol = 0;
    let escriturasSesion = 0;
    const origActualizarRol = repo.actualizarRolCuenta.bind(repo);
    const origAsignarSesion = repo.asignarCapacitadorASesion.bind(repo);
    repo.actualizarRolCuenta = async (...args) => {
      escriturasRol += 1;
      return origActualizarRol(...args);
    };
    repo.asignarCapacitadorASesion = async (...args) => {
      escriturasSesion += 1;
      return origAsignarSesion(...args);
    };

    const origSesion = prisma.sesion.findUnique;
    const origInscripcionMany = prisma.inscripcionSesion.findMany;
    try {
      const mapa = new Map([
        ['sid_adm_mut', admin],
        ['sid_mar_mut', marco],
      ]);
      prisma.sesion.findUnique = async ({ where }) => {
        const u = mapa.get(where.id);
        return u ? { usuarioId: u.id, expiraEn: new Date(Date.now() + 60_000), usuario: u } : null;
      };

      // 1) GET /api/capacitadores excluye ADMINISTRADOR en `cuentas` y filtra solo CAPACITADOR activo en `capacitadoresActivos`
      const resListado = await manejarListarCapacitadoresHttp(
        crearReq('http://localhost:3000/api/capacitadores', { token: tokenAdmin }),
        { repositorio: repo },
      );
      const datosListado = await resListado.json();
      assert.equal(datosListado.cuentas.some((c) => c.role === 'ADMINISTRADOR'), false);
      assert.deepEqual(
        datosListado.capacitadoresActivos.map((c) => c.id),
        ['507f1f77bcf86cd799439023'],
      );

      // 2) Orden ascendente real en Mis sesiones (ses_temprana del 27/12 va antes de ses_001 del 28/12) y 404 en sesión inexistente
      const resMis = await manejarMisSesionesHttp(
        crearReq('http://localhost:3000/api/colaborador/mis-sesiones', { token: tokenMarco }),
        { repositorio: repo },
      );
      const listaMis = (await resMis.json()).sesiones;
      assert.deepEqual(
        listaMis.map((s) => s.id),
        ['ses_temprana', 'ses_001', 'ses_cancelada'],
      );

      const resDetalle404 = await manejarDetalleMiSesionHttp(
        crearReq('http://localhost:3000/api/colaborador/mis-sesiones/  ses_no_existe  ', { token: tokenMarco }),
        '  ses_no_existe  ',
        { repositorio: repo },
      );
      assert.equal(resDetalle404.status, 404);

      const resDetalleVacio = await manejarDetalleMiSesionHttp(
        crearReq('http://localhost:3000/api/colaborador/mis-sesiones/vacio', { token: tokenMarco }),
        '   ',
        { repositorio: repo },
      );
      assert.equal(resDetalleVacio.status, 400);

      // 3) CAPACITADOR inactivo o inexistente al asignar sesión -> 400, y sesión inexistente -> 404
      for (const capInvalido of ['507f1f77bcf86cd799439025', '507f1f77bcf86cd799439999', '   ']) {
        const r = await manejarDesignarSesionHttp(
          crearReq('http://localhost:3000/api/capacitadores/sesiones/ses_003', {
            method: 'PUT',
            token: tokenAdmin,
            body: { capacitadorId: capInvalido },
          }),
          'ses_003',
          { repositorio: repo },
        );
        assert.equal(r.status, 400);
      }

      const resDesignar404 = await manejarDesignarSesionHttp(
        crearReq('http://localhost:3000/api/capacitadores/sesiones/ses_inexistente', {
          method: 'PUT',
          token: tokenAdmin,
          body: { capacitadorId: marco.id },
        }),
        'ses_inexistente',
        { repositorio: repo },
      );
      assert.equal(resDesignar404.status, 404);

      // 4) Trim en IDs con espacios funciona y reasignar el mismo capacitador NO escribe de nuevo
      const resTrimOk = await manejarDesignarSesionHttp(
        crearReq('http://localhost:3000/api/capacitadores/sesiones/ses_003', {
          method: 'PUT',
          token: tokenAdmin,
          body: { capacitadorId: `  ${marco.id}  ` },
        }),
        '  ses_003  ',
        { repositorio: repo },
      );
      assert.equal(resTrimOk.status, 200);
      assert.equal(escriturasSesion, 1);

      const resMismoCap = await manejarDesignarSesionHttp(
        crearReq('http://localhost:3000/api/capacitadores/sesiones/ses_003', {
          method: 'PUT',
          token: tokenAdmin,
          body: { capacitadorId: marco.id },
        }),
        'ses_003',
        { repositorio: repo },
      );
      assert.equal(resMismoCap.status, 200);
      assert.equal(escriturasSesion, 1);

      // 5) Roles inválidos (400), JSON malformado (400), mismo rol no escribe (200) y revocación con sesiones PROGRAMADA (409) vs sin sesiones PROGRAMADA (200)
      for (const rolMalo of ['ADMINISTRADOR', 'SUPERADMIN', '', null]) {
        const r = await manejarAsignarRolCapacitadorHttp(
          crearReq(`http://localhost:3000/api/capacitadores/${marco.id}/rol`, {
            method: 'PATCH',
            token: tokenAdmin,
            body: { rol: rolMalo },
          }),
          marco.id,
          { repositorio: repo },
        );
        assert.equal(r.status, 400);
      }

      const reqJsonMalo = new NextRequest(`http://localhost:3000/api/capacitadores/${marco.id}/rol`, {
        method: 'PATCH',
        headers: {
          cookie: `${NOMBRE_COOKIE}=${tokenAdmin}`,
          origin: 'http://localhost:3000',
          'content-type': 'application/json',
        },
        body: '{invalido',
      });
      assert.equal((await manejarAsignarRolCapacitadorHttp(reqJsonMalo, marco.id, { repositorio: repo })).status, 400);

      const resMismoRol = await manejarAsignarRolCapacitadorHttp(
        crearReq(`http://localhost:3000/api/capacitadores/${marco.id}/rol`, {
          method: 'PATCH',
          token: tokenAdmin,
          body: { rol: 'CAPACITADOR' },
        }),
        `  ${marco.id}  `,
        { repositorio: repo },
      );
      assert.equal(resMismoRol.status, 200);
      assert.equal(escriturasRol, 0);

      // Intentar revocar a Marco mientras lidera sesiones PROGRAMADA -> 409 con sesionConflicto
      const resRevocarBloqueado = await manejarAsignarRolCapacitadorHttp(
        crearReq(`http://localhost:3000/api/capacitadores/${marco.id}/rol`, {
          method: 'PATCH',
          token: tokenAdmin,
          body: { rol: 'COLABORADOR' },
        }),
        marco.id,
        { repositorio: repo },
      );
      assert.equal(resRevocarBloqueado.status, 409);
      assert.ok((await resRevocarBloqueado.json()).sesionConflicto?.id);

      // Una vez que sus sesiones pasan a CANCELADA, la revocación a COLABORADOR procede (200)
      for (const s of sesionesCapacitacion.values()) {
        if (s.capacitadorId === marco.id) s.estado = 'CANCELADA';
      }
      const resRevocarOk = await manejarAsignarRolCapacitadorHttp(
        crearReq(`http://localhost:3000/api/capacitadores/${marco.id}/rol`, {
          method: 'PATCH',
          token: tokenAdmin,
          body: { rol: 'COLABORADOR' },
        }),
        marco.id,
        { repositorio: repo },
      );
      assert.equal(resRevocarOk.status, 200);
      assert.equal((await resRevocarOk.json()).cuenta.role, 'COLABORADOR');
      assert.equal(escriturasRol, 1);

      // Restaurar Marco a CAPACITADOR para probar rutas admin extra (CA-04), aviso no aceptado (403) y fallo 503
      cuentas.get(marco.id).role = 'CAPACITADOR';

      assert.equal(
        (
          await manejarAsignarRolCapacitadorHttp(
            crearReq(`http://localhost:3000/api/capacitadores/${marco.id}/rol`, {
              method: 'PATCH',
              token: tokenMarco,
              body: { rol: 'COLABORADOR' },
            }),
            marco.id,
            { repositorio: repo },
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await editarSesionHttp(
            crearReq('http://localhost:3000/api/sesiones/507f1f77bcf86cd799439041', {
              method: 'PUT',
              token: tokenMarco,
              body: {},
            }),
            { params: Promise.resolve({ id: '507f1f77bcf86cd799439041' }) },
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await cancelarSesionHttp(
            crearReq('http://localhost:3000/api/sesiones/507f1f77bcf86cd799439041/cancelar', {
              method: 'POST',
              token: tokenMarco,
              body: { motivo: 'x' },
            }),
            { params: Promise.resolve({ id: '507f1f77bcf86cd799439041' }) },
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await consultarReportesHttp(
            crearReq('http://localhost:3000/api/reportes/metres', { token: tokenMarco }),
          )
        ).status,
        403,
      );

      // Fallo inesperado del repositorio -> 503 (no 500)
      const repoRoto = {
        ...repo,
        async listarSesionesPorCapacitador() {
          throw new Error('Fallo de red simulado');
        },
      };
      const res503 = await manejarMisSesionesHttp(
        crearReq('http://localhost:3000/api/colaborador/mis-sesiones', { token: tokenMarco }),
        { repositorio: repoRoto },
      );
      assert.equal(res503.status, 503);

      // Sin aceptar aviso de privacidad (HU-023) -> 403
      prisma.aceptacionAviso.findUnique = async () => null;
      const resSinAviso = await manejarMisSesionesHttp(
        crearReq('http://localhost:3000/api/colaborador/mis-sesiones', { token: tokenMarco }),
        { repositorio: repo },
      );
      assert.equal(resSinAviso.status, 403);
    } finally {
      prisma.sesion.findUnique = origSesion;
      prisma.inscripcionSesion.findMany = origInscripcionMany;
    }
  });

  await t.test('HU-018 CA-02 / RNF-010: reprogramar una sesión (PUT /api/sesiones/[id]) que ya tiene capacitador asignado rechaza con 409 si genera solapamiento', async () => {
    const sesionA = {
      id: '507f1f77bcf86cd799439071',
      capacitacionId: '507f1f77bcf86cd799439011',
      estado: 'PROGRAMADA',
      inicio: new Date('2099-08-10T14:00:00.000Z'), // 09:00 Lima
      fin: new Date('2099-08-10T16:00:00.000Z'),    // 11:00 Lima
      modalidad: 'PRESENCIAL',
      lugar: 'Sala 1',
      enlace: null,
      cupo: 15,
      capacitadorId: '507f1f77bcf86cd799439023',
      updatedAt: new Date('2026-12-22T15:00:00.000Z'),
    };
    const sesionB = {
      id: '507f1f77bcf86cd799439072',
      capacitacionId: '507f1f77bcf86cd799439011',
      estado: 'PROGRAMADA',
      inicio: new Date('2099-08-10T19:00:00.000Z'), // 14:00 Lima
      fin: new Date('2099-08-10T21:00:00.000Z'),    // 16:00 Lima
      modalidad: 'PRESENCIAL',
      lugar: 'Sala 2',
      enlace: null,
      cupo: 15,
      capacitadorId: '507f1f77bcf86cd799439023',
      updatedAt: new Date('2026-12-22T15:00:00.000Z'),
    };

    let escrituras = 0;
    const servicioSesiones = crearServicioSesiones({
      buscarCapacitacion: async () => ({ estado: 'PUBLICADA', ambito: 'INTERNO' }),
      buscar: async (id) => (id === sesionB.id ? { ...sesionB } : null),
      listar: async () => [sesionA, sesionB],
      crear: async (d) => d,
      actualizar: async () => {
        escrituras += 1;
        return 1;
      },
      contarInscritosActivos: async () => 0,
      buscarSolapeCapacitador: async (_capId, excluirId, inicio, fin) => {
        if (sesionA.id !== excluirId && seSolapanHorarios(inicio, fin, sesionA.inicio, sesionA.fin)) {
          return { id: sesionA.id, titulo: 'Inducción A', inicio: sesionA.inicio, fin: sesionA.fin };
        }
        return null;
      },
    });

    // Mover sesionB a 10:00–12:00 Lima (15:00–17:00Z) choca con sesionA (14:00–16:00Z) -> 409 sin escribir
    await assert.rejects(
      () =>
        servicioSesiones.editar('usr_admin', sesionB.id, {
          fecha: '2099-08-10',
          horaInicio: '10:00',
          horaFin: '12:00',
          modalidad: 'PRESENCIAL',
          lugar: 'Sala 2',
          cupo: 15,
        }),
      (err) => err.status === 409,
    );
    assert.equal(escrituras, 0);

    // Mover sesionB exactamente a 11:00–13:00 Lima (16:00–18:00Z, contigua a sesionA) -> permitido y escribe 1 vez
    await servicioSesiones.editar('usr_admin', sesionB.id, {
      fecha: '2099-08-10',
      horaInicio: '11:00',
      horaFin: '13:00',
      modalidad: 'PRESENCIAL',
      lugar: 'Sala 2',
      cupo: 15,
    });
    assert.equal(escrituras, 1);
  });
});
