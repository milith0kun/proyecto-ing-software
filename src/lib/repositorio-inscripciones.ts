import { prisma } from '@/lib/prisma';

export async function buscarSesionInscribible(id: string) {
  return prisma.sesionCapacitacion.findUnique({
    where: { id },
    select: { id: true, estado: true, inicio: true, cupo: true },
  });
}

export async function buscarColaboradorInscribible(id: string) {
  return prisma.colaborador.findUnique({
    where: { id },
    select: { id: true, nombre: true, email: true, estado: true },
  });
}

export async function contarInscripcionesActivas(sesionId: string) {
  return prisma.inscripcionSesion.count({ where: { sesionId, estado: 'ACTIVA' } });
}

export async function buscarInscripcionPorColaborador(sesionId: string, colaboradorId: string) {
  return prisma.inscripcionSesion.findUnique({
    where: { sesionId_colaboradorId: { sesionId, colaboradorId } },
  });
}

export async function listarInscripciones(sesionId: string) {
  return prisma.inscripcionSesion.findMany({
    where: { sesionId },
    include: { colaborador: { select: { id: true, nombre: true, email: true } } },
    orderBy: { createdAt: 'asc' },
  });
}

export async function buscarInscripcionPorId(id: string) {
  return prisma.inscripcionSesion.findUnique({
    where: { id },
    include: { colaborador: { select: { id: true, nombre: true, email: true } }, sesion: true },
  });
}

export async function crearInscripcion(sesionId: string, colaboradorId: string) {
  return prisma.inscripcionSesion.create({
    data: { sesionId, colaboradorId, estado: 'ACTIVA' },
  });
}

export async function reactivarInscripcion(id: string) {
  return prisma.inscripcionSesion.update({
    where: { id },
    data: { estado: 'ACTIVA', canceladaEn: null, canceladaPorId: null },
  });
}

export async function cancelarInscripcionPorId(id: string, administradorId: string) {
  return prisma.inscripcionSesion.update({
    where: { id },
    data: { estado: 'CANCELADA', canceladaEn: new Date(), canceladaPorId: administradorId },
  });
}
