import { PrismaClient } from '@prisma/client';
import { inscribirColaboradorEnSesion } from '../src/lib/servicio-inscripciones.ts';

const prisma = new PrismaClient();
let capacitacionId;
let sesionId;
const colaboradorIds = [];

try {
  const sufijo = Date.now().toString();
  const capacitacion = await prisma.capacitacion.create({
    data: {
      titulo: `Prueba concurrente HU-017 ${sufijo}`,
      descripcion: 'Registro temporal eliminado al finalizar la prueba.',
      ambito: 'INTERNO',
      estado: 'BORRADOR',
    },
  });
  capacitacionId = capacitacion.id;

  for (let i = 1; i <= 2; i += 1) {
    const colaborador = await prisma.colaborador.create({
      data: {
        nombre: `Colaborador prueba ${i}`,
        email: `hu017-prueba-${sufijo}-${i}@example.com`,
        estado: 'ACTIVO',
        userId: `${(Date.now() + i).toString(16).padStart(12, '0')}000000000000`.slice(0, 24),
      },
    });
    colaboradorIds.push(colaborador.id);
  }

  const sesion = await prisma.sesionCapacitacion.create({
    data: {
      capacitacionId,
      inicio: new Date(Date.now() + 24 * 60 * 60 * 1000),
      fin: new Date(Date.now() + 25 * 60 * 60 * 1000),
      modalidad: 'VIRTUAL',
      enlace: 'https://example.com/prueba-hu017',
      cupo: 1,
      estado: 'PROGRAMADA',
      inscritosActivos: 0,
    },
  });
  sesionId = sesion.id;

  const resultados = await Promise.allSettled(
    colaboradorIds.map(colaboradorId => inscribirColaboradorEnSesion(sesionId, colaboradorId)),
  );
  const aceptadas = resultados.filter(resultado => resultado.status === 'fulfilled').length;
  const rechazadas = resultados.filter(resultado => resultado.status === 'rejected').length;
  const activas = await prisma.inscripcionSesion.count({
    where: { sesionId, estado: 'ACTIVA' },
  });
  const cupo = await prisma.sesionCapacitacion.findUnique({
    where: { id: sesionId },
    select: { inscritosActivos: true, cupo: true },
  });

  if (aceptadas !== 1 || rechazadas !== 1 || activas !== 1 || cupo?.inscritosActivos !== 1) {
    throw new Error(`Prueba fallida: aceptadas=${aceptadas}, rechazadas=${rechazadas}, activas=${activas}, contador=${cupo?.inscritosActivos}`);
  }

  console.log(`Prueba concurrente aprobada: aceptadas=${aceptadas}, rechazadas=${rechazadas}, activas=${activas}, contador=${cupo.inscritosActivos}, cupo=${cupo.cupo}`);
} finally {
  if (sesionId) {
    await prisma.inscripcionSesion.deleteMany({ where: { sesionId } });
    await prisma.sesionCapacitacion.delete({ where: { id: sesionId } }).catch(() => undefined);
  }
  for (const colaboradorId of colaboradorIds) {
    await prisma.colaborador.delete({ where: { id: colaboradorId } }).catch(() => undefined);
  }
  if (capacitacionId) {
    await prisma.capacitacion.delete({ where: { id: capacitacionId } }).catch(() => undefined);
  }
  await prisma.$disconnect();
}
