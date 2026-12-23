import test from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../src/lib/prisma.ts';
import { crearServicioDerechosDatos } from '../src/lib/derechos-datos.ts';
import { crearRepositorioDerechosDatosPrisma } from '../src/lib/repositorio-derechos-datos.ts';

test('HU-019: «Mis datos» incluye la asistencia', async () => {
  const original = prisma.user.findUnique;
  prisma.user.findUnique = async () => ({
    id: 'u',
    name: 'Ana',
    email: 'ana@x.test',
    role: 'COLABORADOR',
    activo: true,
    createdAt: new Date(),
    colaborador: {
      id: 'c',
      nombre: 'Ana',
      email: 'ana@x.test',
      estado: 'ACTIVO',
      progreso: 0,
      inscripcionesSesion: [
        {
          id: 'i',
          sesionId: 's',
          estado: 'ACTIVA',
          sesion: { inicio: new Date(), capacitacion: { titulo: 'T' } },
          asistencia: { estado: 'PRESENTE', registradoEn: new Date() },
        },
      ],
    },
    progresos: [],
    intentosEvaluacion: [],
    aceptacionesAviso: [],
    solicitudesDatos: [],
  });
  try {
    const datos = await crearServicioDerechosDatos(
      crearRepositorioDerechosDatosPrisma(),
    ).obtenerMisDatos('u');
    assert.equal(datos.inscripcionesSesion[0].estadoAsistencia, 'PRESENTE');
  } finally {
    prisma.user.findUnique = original;
  }
});
