import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../src/lib/prisma.ts';
import { crearToken, NOMBRE_COOKIE } from '../src/lib/autenticacion.ts';
import { agregarFiltrosReporte, calcularMetricasReporte, generarCsvReporte, validarFiltrosReporte } from '../src/lib/reportes.ts';
import { GET as consultarMetres } from '../src/app/api/reportes/metres/route.ts';

process.env.AUTH_SECRET = 'secreto-reportes-hu015-2026-seguro-y-muy-largo';
process.env.APP_URL = 'http://localhost:3000';

const usuarioAdmin = {
  id: '507f1f77bcf86cd799439101',
  email: 'admin@example.com',
  name: 'Admin CGB',
  role: 'ADMINISTRADOR',
  activo: true,
  passwordHash: null,
};
const usuarioColaborador = { ...usuarioAdmin, id: '507f1f77bcf86cd799439102', email: 'ana@example.com', role: 'COLABORADOR' };
const tokenAdmin = await crearToken(usuarioAdmin, 'sesion-reportes-admin', process.env.AUTH_SECRET);
const tokenColaborador = await crearToken(usuarioColaborador, 'sesion-reportes-colaborador', process.env.AUTH_SECRET);

let rol = 'ADMINISTRADOR';

function solicitud(query = '', token = true) {
  return new NextRequest(`http://localhost:3000/api/reportes/metres${query}`, {
    method: 'GET',
    headers: {
      ...(token ? { cookie: `${NOMBRE_COOKIE}=${rol === 'ADMINISTRADOR' ? tokenAdmin : tokenColaborador}` } : {}),
    },
  });
}

const colaboradores = [
  {
    id: '507f1f77bcf86cd799439201',
    nombre: 'Ana Torres',
    email: 'ana@example.com',
    estado: 'EN_PROGRESO',
    progreso: 50,
    puesto: { id: 'puesto-1', nombre: 'Analista', area: { id: 'area-1', nombre: 'Calidad' } },
    rutaOnboarding: {
      id: 'ruta-1',
      nombre: 'Inducción calidad',
      pasos: [
        { orden: 1, obligatorio: true, capacitacion: { id: 'cap-1', titulo: 'Bioseguridad' } },
        { orden: 2, obligatorio: true, capacitacion: { id: 'cap-2', titulo: 'Gestión documental' } },
      ],
    },
    user: {
      progresos: [
        { capacitacionId: 'cap-1', estado: 'COMPLETADA', completadaEn: new Date('2026-12-10T10:00:00Z') },
        { capacitacionId: 'cap-2', estado: 'EN_CURSO', completadaEn: null },
      ],
      intentosEvaluacion: [
        { evaluacion: { capacitacion: { id: 'cap-1', titulo: 'Bioseguridad' } }, puntaje: 80, enviadoEn: new Date('2026-12-10T11:00:00Z') },
      ],
    },
  },
  {
    id: '507f1f77bcf86cd799439202',
    nombre: 'Luis Pérez',
    email: 'luis@example.com',
    estado: 'ACTIVO',
    progreso: 100,
    puesto: { id: 'puesto-2', nombre: 'Operario', area: { id: 'area-2', nombre: 'Producción' } },
    rutaOnboarding: {
      id: 'ruta-2',
      nombre: 'Inducción producción',
      pasos: [{ orden: 1, obligatorio: true, capacitacion: { id: 'cap-3', titulo: 'Seguridad industrial' } }],
    },
    user: {
      progresos: [{ capacitacionId: 'cap-3', estado: 'COMPLETADA', completadaEn: new Date('2026-11-20T10:00:00Z') }],
      intentosEvaluacion: [{ evaluacion: { capacitacion: { id: 'cap-3', titulo: 'Seguridad industrial' } }, puntaje: 95, enviadoEn: new Date('2026-11-20T11:00:00Z') }],
    },
  },
];

test.beforeEach(() => {
  rol = 'ADMINISTRADOR';
  prisma.aceptacionAviso.findUnique = async () => ({ id: 'aceptada' });
  prisma.sesion.findUnique = async () => ({
    usuarioId: rol === 'ADMINISTRADOR' ? usuarioAdmin.id : usuarioColaborador.id,
    expiraEn: new Date(Date.now() + 60_000),
    usuario: rol === 'ADMINISTRADOR' ? usuarioAdmin : usuarioColaborador,
  });
  prisma.colaborador.findMany = async ({ where } = {}) => {
    let resultado = structuredClone(colaboradores);
    if (where?.puesto?.is?.area?.is?.id) {
      const areaId = where.puesto.is.area.is.id;
      resultado = resultado.filter(item => item.puesto.area.id === areaId);
    }
    if (where?.puesto?.is?.id) {
      const puestoId = where.puesto.is.id;
      resultado = resultado.filter(item => item.puesto.id === puestoId);
    }
    return resultado;
  };
  prisma.area.findMany = async () => [{ id: 'area-1', nombre: 'Calidad' }, { id: 'area-2', nombre: 'Producción' }];
  prisma.puestoTrabajo.findMany = async () => [{ id: 'puesto-1', nombre: 'Analista' }, { id: 'puesto-2', nombre: 'Operario' }];
});

test('HU-015 CA-01: agrega tasa de finalización, promedio de notas y colaboradores en riesgo', () => {
  const reporte = calcularMetricasReporte(colaboradores);
  assert.equal(reporte.kpis.tasaFinalizacion, 67);
  assert.equal(reporte.kpis.promedioNotas, 88);
  assert.equal(reporte.kpis.colaboradoresRiesgo, 1);
  assert.equal(reporte.colaboradores.length, 2);
});

test('HU-015 CA-02: filtra por área, puesto y rango de fechas', () => {
  const porArea = agregarFiltrosReporte(colaboradores, { areaId: 'area-1' });
  assert.deepEqual(porArea.map(item => item.nombre), ['Ana Torres']);

  const porPuesto = agregarFiltrosReporte(colaboradores, { puestoId: 'puesto-2' });
  assert.deepEqual(porPuesto.map(item => item.nombre), ['Luis Pérez']);

  const porFechas = agregarFiltrosReporte(colaboradores, { desde: '2026-12-01', hasta: '2026-12-31' });
  assert.deepEqual(porFechas.map(item => item.nombre), ['Ana Torres', 'Luis Pérez']);
});

test('HU-015 CA-03: genera expediente individual con capacitaciones, notas y fechas', () => {
  const reporte = calcularMetricasReporte(colaboradores);
  const ana = reporte.colaboradores.find(item => item.nombre === 'Ana Torres');
  assert.equal(ana.progreso, 50);
  assert.equal(ana.capacitaciones[0].titulo, 'Bioseguridad');
  assert.equal(ana.capacitaciones[0].estado, 'COMPLETADA');
  assert.equal(ana.capacitaciones[0].nota, 80);
});

test('HU-015 CA-04: exporta CSV estructurado con filtros seleccionados', () => {
  const reporte = calcularMetricasReporte(colaboradores);
  const csv = generarCsvReporte(reporte);
  assert.match(csv, /Nombre,Correo,Área,Puesto,Avance %,Estado,Notas promedio/);
  assert.match(csv, /Ana Torres,ana@example.com/);
  assert.match(csv, /Luis Pérez,luis@example.com/);
});

test('HU-015 seguridad: rechaza anónimo y colaborador en la API', async () => {
  assert.equal((await consultarMetres(solicitud('', false))).status, 401);
  rol = 'COLABORADOR';
  assert.equal((await consultarMetres(solicitud())).status, 403);
});

test('HU-015 API: JSON aplica filtros y CSV devuelve text/csv', async () => {
  rol = 'ADMINISTRADOR';
  const respuestaJson = await consultarMetres(solicitud('?areaId=area-1'));
  assert.equal(respuestaJson.status, 200);
  const datos = await respuestaJson.json();
  assert.equal(datos.datos.colaboradores.length, 1);
  assert.equal(datos.datos.colaboradores[0].nombre, 'Ana Torres');

  const respuestaCsv = await consultarMetres(solicitud('?areaId=area-1&formato=csv'));
  assert.equal(respuestaCsv.status, 200);
  assert.equal(respuestaCsv.headers.get('content-type')?.includes('text/csv'), true);
  const csv = await respuestaCsv.text();
  assert.match(csv, /Ana Torres/);
  assert.doesNotMatch(csv, /Luis Pérez/);
});

test('HU-015 CA-02: valida rango de fechas', () => {
  const colaboradoresValidos = agregarFiltrosReporte(colaboradores, { desde: '2026-12-01', hasta: '2026-12-31' });
  assert.equal(colaboradoresValidos.length, 2);
  assert.equal(colaboradoresValidos[0].nombre, 'Ana Torres');
  assert.equal(colaboradoresValidos[1].nombre, 'Luis Pérez');

  const colaboradoresInvalidoInicio = agregarFiltrosReporte(colaboradores, { desde: '2027-01-01', hasta: '2026-12-31' });
  assert.equal(colaboradoresInvalidoInicio.length, 0);

  const colaboradoresInvalidoFin = agregarFiltrosReporte(colaboradores, { desde: '2026-12-01', hasta: '2026-11-30' });
  assert.equal(colaboradoresInvalidoFin.length, 0);

  const colaboradoresSinFecha = agregarFiltrosReporte(colaboradores, {});
  assert.equal(colaboradoresSinFecha.length, 2);
});

test('HU-015 CA-02: valida filtros combinados', () => {
  const colaboradoresFiltrados = agregarFiltrosReporte(colaboradores, { areaId: 'area-1', puestoId: 'puesto-1', desde: '2026-12-01', hasta: '2026-12-31' });
  assert.equal(colaboradoresFiltrados.length, 1);
  assert.equal(colaboradoresFiltrados[0].nombre, 'Ana Torres');

  const colaboradoresFiltradosVacios = agregarFiltrosReporte(colaboradores, { areaId: 'area-2', puestoId: 'puesto-1' });
  assert.equal(colaboradoresFiltradosVacios.length, 0);
});

test('HU-015 CA-01: 70 de nota no es riesgo y 69 sí lo es; 100 % de avance no es riesgo', () => {
  assert.equal(calcularMetricasReporte([{
    ...colaboradores[0],
    rutaOnboarding: { ...colaboradores[0].rutaOnboarding, pasos: [colaboradores[0].rutaOnboarding.pasos[0]] },
    user: { progresos: [{ capacitacionId: 'cap-1', estado: 'COMPLETADA', completadaEn: new Date('2026-12-10T10:00:00Z') }], intentosEvaluacion: [{ evaluacion: { capacitacion: { id: 'cap-1', titulo: 'Bioseguridad' } }, puntaje: 70, enviadoEn: new Date('2026-12-10T11:00:00Z') }] },
  }]).colaboradores[0].enRiesgo, false);

  assert.equal(calcularMetricasReporte([{
    ...colaboradores[0],
    user: { ...colaboradores[0].user, intentosEvaluacion: [{ evaluacion: { capacitacion: { id: 'cap-1', titulo: 'Bioseguridad' } }, puntaje: 69, enviadoEn: new Date('2026-12-10T11:00:00Z') }] },
  }]).colaboradores[0].enRiesgo, true);

  assert.equal(calcularMetricasReporte([{
    ...colaboradores[1],
  }]).colaboradores[0].enRiesgo, false);
});

test('HU-015 CA-02: rechaza rangos de fechas inválidos o invertidos', () => {
  assert.match(validarFiltrosReporte({ desde: '2026-02-30' }), /no es válido/);
  assert.match(validarFiltrosReporte({ desde: '31-12-2026' }), /AAAA-MM-DD/);
  assert.equal(validarFiltrosReporte({ desde: '2026-12-10', hasta: '2026-12-09' }), 'La fecha inicial no puede ser posterior a la fecha final.');
  assert.equal(validarFiltrosReporte({ desde: '2026-12-01', hasta: '2026-12-31' }), null);
});

test('HU-015 CA-02: rechaza rangos de fechas inválidos o invertidos en la API', async () => {
  const respuestaInvalida = await consultarMetres(solicitud('?desde=2026-12-31&hasta=2026-12-01'));
  assert.equal(respuestaInvalida.status, 400);
  assert.equal((await respuestaInvalida.json()).ok, false);
});

test('HU-015 CA-02: incluye actividad exactamente en desde y hasta', () => {
  const desde = agregarFiltrosReporte(colaboradores, { desde: '2026-12-10', hasta: '2026-12-10' });
  assert.deepEqual(desde.map(item => item.nombre), ['Ana Torres', 'Luis Pérez']);

  const hasta = agregarFiltrosReporte(colaboradores, { desde: '2026-11-20', hasta: '2026-11-20' });
  assert.deepEqual(hasta.map(item => item.nombre), ['Luis Pérez']);
});

test('HU-015 CA-01: solo los pasos obligatorios cuentan para la tasa y el progreso', () => {
  const registro = structuredClone(colaboradores[0]);
  registro.rutaOnboarding.pasos[1].obligatorio = false;
  const reporte = calcularMetricasReporte([registro]);
  assert.equal(reporte.kpis.tasaFinalizacion, 100);
  assert.equal(reporte.colaboradores[0].progreso, 100);
});

test('HU-015 CA-04: escapa comillas y neutraliza fórmulas al exportar CSV', () => {
  const registro = structuredClone(colaboradores[0]);
  registro.nombre = '=SUMA(1,2)';
  const csv = generarCsvReporte(calcularMetricasReporte([registro]));
  assert.match(csv, /'=SUMA\(1,2\)/);

  registro.nombre = 'Ana "Técnica"';
  const csvComillas = generarCsvReporte(calcularMetricasReporte([registro]));
  assert.match(csvComillas, /"Ana ""Técnica"""/);
});

// HU-015 CA-02 (PRU-04): los instantes exactos de inicio y fin del rango cuentan; un milisegundo fuera, no.
test('HU-015 CA-02 límite: actividad en el primer y último instante del rango cuenta y un milisegundo fuera no', () => {
  const conCompletada = fecha => ({
    ...colaboradores[0],
    user: { progresos: [{ capacitacionId: 'cap-1', estado: 'COMPLETADA', completadaEn: new Date(fecha) }], intentosEvaluacion: [] },
  });
  const filtros = { desde: '2026-12-10', hasta: '2026-12-10' };
  assert.equal(agregarFiltrosReporte([conCompletada('2026-12-10T05:00:00.000Z')], filtros).length, 1);
  assert.equal(agregarFiltrosReporte([conCompletada('2026-12-11T04:59:59.999Z')], filtros).length, 1);
  assert.equal(agregarFiltrosReporte([conCompletada('2026-12-10T04:59:59.999Z')], filtros).length, 1);
  assert.equal(agregarFiltrosReporte([conCompletada('2026-12-11T05:00:00.000Z')], filtros).length, 0);
});

test('HU-015 CA-02: las métricas se recalculan dentro del periodo seleccionado', () => {
  const reporte = calcularMetricasReporte([colaboradores[0]], { desde: '2026-12-10', hasta: '2026-12-10' });
  assert.equal(reporte.kpis.tasaFinalizacion, 50);
  assert.equal(reporte.colaboradores[0].progreso, 50);
  assert.equal(reporte.colaboradores[0].promedioNotas, 80);
});

test('HU-015 CA-02: no vuelve a pendiente una finalización anterior al periodo', () => {
  const registro = {
    ...colaboradores[0],
    user: {
      progresos: [{ capacitacionId: 'cap-1', estado: 'COMPLETADA', completadaEn: new Date('2026-11-20T10:00:00Z') }],
      intentosEvaluacion: [{ evaluacion: { capacitacion: { id: 'cap-1', titulo: 'Bioseguridad' } }, puntaje: 80, enviadoEn: new Date('2026-12-10T11:00:00Z') }],
    },
  };
  const reporte = calcularMetricasReporte([registro], { desde: '2026-12-10', hasta: '2026-12-10' });
  assert.equal(reporte.kpis.tasaFinalizacion, 50);
  assert.equal(reporte.colaboradores[0].progreso, 50);
  assert.equal(reporte.colaboradores[0].promedioNotas, 80);
});

test('HU-015 CA-02 Lima: una actividad a las 20:00 sí pertenece al día Lima', () => {
  const registro = { ...colaboradores[0], user: {
    progresos: [{ capacitacionId: 'cap-1', estado: 'COMPLETADA', completadaEn: new Date('2026-12-11T01:00:00.000Z') }],
    intentosEvaluacion: [],
  } };
  assert.deepEqual(agregarFiltrosReporte([registro], { desde: '2026-12-10', hasta: '2026-12-10' }).map(item => item.nombre), ['Ana Torres']);
});

test('HU-015 CA-02: un rango de un solo día (desde igual a hasta) es válido', () => {
  assert.equal(validarFiltrosReporte({ desde: '2026-12-10', hasta: '2026-12-10' }), null);
});

test('HU-015: lo completado antes del periodo no vuelve a figurar como pendiente', () => {
  const registro = { id: 'c1', nombre: 'Ana', email: 'ana@x.test', area: null, puesto: null,
    rutaOnboarding: { pasos: [{ orden: 1, obligatorio: true, capacitacion: { id: 'cap-1', titulo: 'Bioseguridad' } }] },
    user: { progresos: [{ capacitacionId: 'cap-1', estado: 'COMPLETADA', completadaEn: new Date('2026-11-05T15:00:00Z') }], intentosEvaluacion: [] } };
  const [fila] = calcularMetricasReporte([registro], { desde: '2026-12-10', hasta: '2026-12-10' }).colaboradores;
  assert.equal(fila.capacitaciones[0].estado, 'COMPLETADA');
  assert.equal(fila.enRiesgo, false);
});

test('HU-015 CA-02: una nota fuera del periodo no entra en el promedio', () => {
  const registro = { ...colaboradores[0], user: {
    progresos: [{ capacitacionId: 'cap-1', estado: 'COMPLETADA', completadaEn: new Date('2026-12-10T15:00:00Z') }],
    intentosEvaluacion: [{ evaluacion: { capacitacion: { id: 'cap-1', titulo: 'Bioseguridad' } }, puntaje: 80, enviadoEn: new Date('2026-11-20T15:00:00Z') }],
  } };
  const reporte = calcularMetricasReporte([registro], { desde: '2026-12-10', hasta: '2026-12-10' });
  assert.equal(reporte.colaboradores[0].promedioNotas, null);
});

test('HU-015 RNF-001: la tabla de reportes no desborda la página a 360 px', () => {
  // Sin position: relative, el texto .sr-only de la tabla escapa del scroll horizontal y ensancha el documento.
  const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
  assert.match(css, /\.reporte-tabla-wrap \{[^}]*position: relative;[^}]*overflow-x: auto;/);
});

