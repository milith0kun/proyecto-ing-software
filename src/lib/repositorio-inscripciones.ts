import { prisma } from '@/lib/prisma';
import { InscripcionError } from '@/lib/inscripcion-error';

export async function buscarSesionInscribible(id: string) {
  return prisma.sesionCapacitacion.findUnique({
    where: { id },
    select: { id: true, estado: true, inicio: true, cupo: true, inscritosActivos: true },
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

export async function inscribirInscripcionAtomica(sesionId: string, colaboradorId: string) {
  for (let intento = 0; intento < 3; intento += 1) {
    try {
      return await prisma.$transaction(async tx => {
        const sesion = await tx.sesionCapacitacion.findUnique({
          where: { id: sesionId },
          select: { id: true, estado: true, inicio: true, cupo: true, inscritosActivos: true },
        });
        const colaborador = await tx.colaborador.findUnique({
          where: { id: colaboradorId },
          select: { id: true, nombre: true, email: true, estado: true },
        });
        const existente = await tx.inscripcionSesion.findUnique({
          where: { sesionId_colaboradorId: { sesionId, colaboradorId } },
        });

        if (!sesion) throw new InscripcionError('Sesión no encontrada.', 404);
        if (!colaborador) throw new InscripcionError('El colaborador no existe.', 404);
        if (colaborador.estado !== 'ACTIVO') throw new InscripcionError('El colaborador no está activo.', 409);
        if (sesion.estado !== 'PROGRAMADA') throw new InscripcionError('La sesión no admite inscripciones.', 409);
        if (sesion.inicio && sesion.inicio <= new Date()) throw new InscripcionError('La sesión ya inició.', 409);
        if (existente?.estado === 'ACTIVA') throw new InscripcionError('El colaborador ya está inscrito en la sesión.', 409);

        const reservada = await tx.sesionCapacitacion.updateMany({
          where: { id: sesionId, estado: 'PROGRAMADA', inscritosActivos: { lt: sesion.cupo } },
          data: { inscritosActivos: { increment: 1 } },
        });
        if (reservada.count !== 1) throw new InscripcionError('La sesión no tiene cupo disponible.', 409);

        const inscrita = existente
          ? await tx.inscripcionSesion.update({
              where: { id: existente.id },
              data: { estado: 'ACTIVA', canceladaEn: null, canceladaPorId: null },
            })
          : await tx.inscripcionSesion.create({
              data: { sesionId, colaboradorId, estado: 'ACTIVA' },
            });

        return {
          inscripcion: inscrita,
          cupoLibre: Math.max(0, sesion.cupo - (sesion.inscritosActivos + 1)),
        };
      });
    } catch (error) {
      const codigo = typeof error === 'object' && error !== null && 'code' in error ? (error as { code?: string }).code : undefined;
      if (codigo === 'P2034' || codigo === 'P2002') {
        if (intento === 2) throw new InscripcionError('Conflicto al inscribir, intente nuevamente.', 409);
      } else {
        throw error;
      }
    }
  }
  throw new InscripcionError('Conflicto al inscribir, intente nuevamente.', 409);
}

export async function cancelarInscripcionAtomica(sesionId: string, inscripcionId: string, administradorId: string) {
  return prisma.$transaction(async tx => {
    const sesion = await tx.sesionCapacitacion.findUnique({
      where: { id: sesionId },
      select: { id: true, estado: true, inicio: true, cupo: true, inscritosActivos: true },
    });
    const inscripcion = await tx.inscripcionSesion.findUnique({
      where: { id: inscripcionId },
      include: { colaborador: { select: { id: true, nombre: true, email: true } }, sesion: true },
    });

    if (!sesion) throw new InscripcionError('Sesión no encontrada.', 404);
    if (!inscripcion || inscripcion.sesionId !== sesionId) throw new InscripcionError('Inscripción no encontrada.', 404);
    if (sesion.inicio && sesion.inicio <= new Date()) throw new InscripcionError('La sesión ya inició.', 409);
    if (inscripcion.estado !== 'ACTIVA') throw new InscripcionError('La inscripción ya está cancelada.', 409);

    const liberada = await tx.sesionCapacitacion.updateMany({
      where: { id: sesionId, inscritosActivos: { gt: 0 } },
      data: { inscritosActivos: { decrement: 1 } },
    });
    if (liberada.count !== 1) throw new InscripcionError('No se pudo liberar el cupo.', 409);

    const actualizada = await tx.inscripcionSesion.update({
      where: { id: inscripcionId },
      data: { estado: 'CANCELADA', canceladaEn: new Date(), canceladaPorId: administradorId },
    });

    return {
      inscripcion: actualizada,
      cupoLibre: Math.max(0, sesion.cupo - Math.max(0, sesion.inscritosActivos - 1)),
    };
  });
}
