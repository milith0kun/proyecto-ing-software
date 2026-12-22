import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import {
  construirRegistroColaborador,
  asignarRutaOnboarding,
  ESTADOS_COLABORADOR,
} from '../src/lib/colaboradores.ts';
import { crearIdentificadorColaborador, crearInvitacionColaborador } from '../src/lib/invitacion-colaborador.ts';
import { registrarColaborador } from '../src/lib/servicio-colaboradores.ts';

const puestoAnalista = {
  id: 'puesto-analista-rh',
  nombre: 'Analista de RR. HH.',
  rutaOnboardingId: 'ruta-rh-001',
};

const rutaOnboarding = {
  id: 'ruta-rh-001',
  nombre: 'Inducción RH',
  activa: true,
  descripcion: 'Ruta obligatoria para nuevos colaboradores de RR. HH.',
};

test('HU-009: CA-01 Registro individual crea el colaborador en estado PENDIENTE_ACTIVACION', () => {
  const colaborador = construirRegistroColaborador({
    nombre: 'María López',
    email: 'maria.lopez@cgb.latam',
    puestoId: puestoAnalista.id,
  });

  assert.equal(colaborador.estado, 'PENDIENTE_ACTIVACION');
  assert.equal(colaborador.nombre, 'María López');
  assert.equal(colaborador.email, 'maria.lopez@cgb.latam');
  assert.equal(colaborador.puestoId, puestoAnalista.id);
  assert.ok(ESTADOS_COLABORADOR.includes(colaborador.estado));
});

test('HU-009: CA-02 Asignación automática de ruta según puesto', () => {
  const registro = construirRegistroColaborador({
    nombre: 'Carlos Díaz',
    email: 'carlos.diaz@cgb.latam',
    puestoId: puestoAnalista.id,
  });

  const asignado = asignarRutaOnboarding(registro, puestoAnalista, rutaOnboarding);

  assert.equal(asignado.rutaAsignada?.id, 'ruta-rh-001');
  assert.equal(asignado.rutaAsignada?.nombre, 'Inducción RH');
  assert.equal(asignado.progreso, 0);
  assert.equal(asignado.estado, 'PENDIENTE_ACTIVACION');
});

test('HU-009: CA-03 Generación de token seguro de invitación', () => {
  const registro = construirRegistroColaborador({
    nombre: 'Lucía Silva',
    email: 'lucia.silva@cgb.latam',
    puestoId: puestoAnalista.id,
  });

  const invitacion = crearInvitacionColaborador(registro, 'https://app.cgb.latam');

  assert.ok(invitacion.token.length > 20);
  assert.equal(invitacion.tokenActivacionHash, createHash('sha256').update(invitacion.token).digest('hex'));
  assert.match(invitacion.enlaceActivacion, /^https:\/\/app\.cgb\.latam\/activar-cuenta\?token=/);
  assert.ok(invitacion.expiraEn instanceof Date);
  assert.equal(invitacion.expiraEn.getTime() - Date.now() > 47 * 60 * 60 * 1000, true);
});

test('HU-009: TDD BDD - Registro completo con ruta e invitación', () => {
  const base = construirRegistroColaborador({
    id: crearIdentificadorColaborador(),
    nombre: 'Esteban Ruiz',
    email: 'esteban.ruiz@cgb.latam',
    puestoId: puestoAnalista.id,
  });
  const registro = asignarRutaOnboarding(base, puestoAnalista, rutaOnboarding);
  const invitacion = crearInvitacionColaborador(registro, 'https://app.cgb.latam');

  assert.equal(registro.estado, 'PENDIENTE_ACTIVACION');
  assert.equal(registro.rutaAsignada?.id, 'ruta-rh-001');
  assert.equal(registro.progreso, 0);
  assert.ok(invitacion.tokenActivacion.length > 20);
  assert.match(invitacion.enlaceActivacion, /^https:\/\/app\.cgb\.latam\/activar-cuenta\?token=/);
});

test('HU-009: falla si APP_URL no está configurada', async () => {
  const appUrl = process.env.APP_URL;
  delete process.env.APP_URL;
  try {
    await assert.rejects(
      registrarColaborador({ nombre: 'Ana Torres', email: 'ana@example.com', puestoId: puestoAnalista.id }),
      /APP_URL debe estar configurada/,
    );
  } finally {
    if (appUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = appUrl;
  }
});

test('HU-009: rechaza crear invitación sin URL base', () => {
  const registro = construirRegistroColaborador({
    nombre: 'Ana Torres',
    email: 'ana@example.com',
    puestoId: puestoAnalista.id,
  });

  assert.throws(() => crearInvitacionColaborador(registro, ''), /APP_URL debe estar configurada/);
});
