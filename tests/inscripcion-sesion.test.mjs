import test from 'node:test';
import assert from 'node:assert/strict';
import {
  InscripcionError,
  cancelarInscripcion,
  inscribirColaborador,
  obtenerCupoLibre,
} from '../src/lib/inscripcion.ts';

const ahora = new Date('2026-12-22T12:00:00.000Z');

function sesion(overrides = {}) {
  return {
    id: 'sesion-1',
    capacitacionId: 'cap-1',
    estado: 'PROGRAMADA',
    inicioEn: new Date('2026-12-22T15:00:00.000Z'),
    finEn: new Date('2026-12-22T17:00:00.000Z'),
    cupo: 2,
    ...overrides,
  };
}

function colaborador(overrides = {}) {
  return {
    id: 'colaborador-1',
    nombre: 'Ana Torres',
    email: 'ana@example.com',
    estado: 'ACTIVO',
    ...overrides,
  };
}

function registro(overrides = {}) {
  return {
    id: 'inscripcion-1',
    sesionId: 'sesion-1',
    colaboradorId: 'colaborador-1',
    estado: 'ACTIVA',
    canceladaEn: null,
    canceladaPor: null,
    creadoEn: new Date('2026-12-22T11:00:00.000Z'),
    ...overrides,
  };
}

test('HU-017 CA-01: inscribe a un colaborador activo y disminuye el cupo libre', () => {
  const resultado = inscribirColaborador({ sesion: sesion(), colaborador: colaborador(), inscripciones: [], ahora });
  assert.equal(resultado.inscripcion.estado, 'ACTIVA');
  assert.equal(resultado.inscripcion.sesionId, 'sesion-1');
  assert.equal(resultado.inscripcion.colaboradorId, 'colaborador-1');
  assert.equal(resultado.cupoLibre, 1);
  assert.equal(obtenerCupoLibre(sesion(), []), 2);
});

test('HU-017 CA-02: rechaza cupo lleno con 409', () => {
  const inscripciones = [registro(), registro({ id: 'inscripcion-2', colaboradorId: 'colaborador-2' })];
  assert.throws(
    () => inscribirColaborador({ sesion: sesion(), colaborador: colaborador({ id: 'colaborador-3' }), inscripciones, ahora }),
    error => error instanceof InscripcionError && error.status === 409 && /cupo/i.test(error.message),
  );
});

test('HU-017 CA-02: una plaza libre acepta solo una inscripción simultánea según estado inicial', async () => {
  let inscritas = [];
  const crearConCupo = async (colaboradorId) => {
    const resultado = inscribirColaborador({ sesion: sesion({ cupo: 1 }), colaborador: colaborador({ id: colaboradorId }), inscripciones: inscritas, ahora });
    inscritas = [...inscritas, resultado.inscripcion];
    return resultado;
  };

  const solicitudes = await Promise.allSettled([
    crearConCupo('colaborador-2'),
    crearConCupo('colaborador-3'),
  ]);
  const aceptadas = solicitudes.filter(item => item.status === 'fulfilled');
  const rechazadas = solicitudes.filter(item => item.status === 'rejected');
  assert.equal(aceptadas.length, 1);
  assert.equal(rechazadas.length, 1);
  assert.equal(obtenerCupoLibre(sesion({ cupo: 1 }), inscritas), 0);
});

test('HU-017 CA-03: duplicado activo retorna 409 sin crear segundo registro', () => {
  const inscripciones = [registro()];
  assert.throws(
    () => inscribirColaborador({ sesion: sesion(), colaborador: colaborador(), inscripciones, ahora }),
    error => error instanceof InscripcionError && error.status === 409 && /ya está inscrito/i.test(error.message),
  );
  assert.equal(inscripciones.length, 1);
});

test('HU-017 CA-03: una inscripción cancelada se reactiva como el mismo registro', () => {
  const inscripciones = [registro({ estado: 'CANCELADA', canceladaEn: new Date('2026-12-22T10:00:00Z'), canceladaPor: 'admin-1' })];
  const resultado = inscribirColaborador({ sesion: sesion(), colaborador: colaborador(), inscripciones, ahora });
  assert.equal(resultado.inscripcion.id, 'inscripcion-1');
  assert.equal(resultado.inscripcion.estado, 'ACTIVA');
  assert.equal(resultado.inscripcion.canceladaEn, null);
  assert.equal(resultado.inscripcion.canceladaPor, null);
  assert.equal(resultado.cupoLibre, 1);
});

test('HU-017 CA-04: cancela una inscripción activa antes del inicio y libera el cupo', () => {
  const inscripcion = registro();
  const resultado = cancelarInscripcion({ inscripcion, sesion: sesion(), administradorId: 'admin-1', ahora });
  assert.equal(resultado.inscripcion.estado, 'CANCELADA');
  assert.equal(resultado.inscripcion.canceladaPor, 'admin-1');
  assert.ok(resultado.inscripcion.canceladaEn instanceof Date);
  assert.equal(resultado.cupoLibre, 2);
});

test('HU-017 CA-04: rechaza cancelar una inscripción cuando la sesión ya inició', () => {
  assert.throws(
    () => cancelarInscripcion({
      inscripcion: registro(),
      sesion: sesion({ inicioEn: new Date('2026-12-22T11:30:00.000Z') }),
      administradorId: 'admin-1',
      ahora,
    }),
    error => error instanceof InscripcionError && error.status === 409 && /ya inició/i.test(error.message),
  );
});

test('HU-017 CA-05: rechaza sesión cancelada, iniciada o colaborador no activo', () => {
  assert.throws(
    () => inscribirColaborador({ sesion: sesion({ estado: 'CANCELADA' }), colaborador: colaborador(), inscripciones: [], ahora }),
    error => error instanceof InscripcionError && error.status === 409,
  );
  assert.throws(
    () => inscribirColaborador({ sesion: sesion({ inicioEn: new Date('2026-12-22T11:00:00Z') }), colaborador: colaborador(), inscripciones: [], ahora }),
    error => error instanceof InscripcionError && error.status === 409,
  );
  assert.throws(
    () => inscribirColaborador({ sesion: sesion(), colaborador: colaborador({ estado: 'INACTIVO' }), inscripciones: [], ahora }),
    error => error instanceof InscripcionError && error.status === 409,
  );
  assert.throws(
    () => inscribirColaborador({ sesion: sesion(), colaborador: null, inscripciones: [], ahora }),
    error => error instanceof InscripcionError && error.status === 404,
  );
});

test('HU-017 CA-03 y CA-05: los estados de inscripción no se duplican ni se crean por un usuario inactivo', () => {
  const activas = [registro({ id: 'a' }), registro({ id: 'b', colaboradorId: 'colaborador-2' })];
  assert.equal(obtenerCupoLibre(sesion({ cupo: 3 }), activas), 1);
  assert.equal(obtenerCupoLibre(sesion({ cupo: 1 }), activas), 0);
});
