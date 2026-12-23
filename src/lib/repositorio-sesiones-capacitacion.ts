import { prisma } from '@/lib/prisma';
import {
  ejecutarEnSeriePorCapacitador,
  ErrorCapacitadores,
  seSolapanHorarios,
  type SesionAsignable,
} from '@/lib/capacitadores';
import type { RepositorioSesiones, SesionRegistro } from '@/lib/sesiones-capacitacion';

const REGEX_OBJECT_ID = /^[a-f\d]{24}$/i;

function esConflictoTransaccionPrisma(error: unknown): boolean {
  return (error as { code?: string })?.code === 'P2034';
}

const INCLUIR_SESION_CAPACITADOR = {
  capacitacion: { select: { titulo: true } },
  capacitador: { select: { id: true, name: true, email: true } },
  inscripciones: {
    where: { estado: 'ACTIVA' },
    include: { colaborador: { select: { nombre: true, email: true } } },
    orderBy: { createdAt: 'asc' as const },
  },
};

export const repositorioSesiones: RepositorioSesiones = {
  buscarCapacitacion: id => prisma.capacitacion.findUnique({ where: { id }, select: { estado: true, ambito: true } }),
  buscar: async id => (await prisma.sesionCapacitacion.findUnique({ where: { id } })) as SesionRegistro | null,
  listar: () =>
    prisma.sesionCapacitacion.findMany({
      orderBy: { inicio: 'asc' },
      include: {
        capacitacion: { select: { titulo: true } },
        capacitador: { select: { id: true, name: true, email: true } },
      },
    }),
  crear: datos => prisma.sesionCapacitacion.create({ data: datos }),
  actualizar: async (id, leidoEn, datos, cambios) => {
    const cambiaHorario = datos.inicio !== undefined || datos.fin !== undefined;
    if (!cambiaHorario) {
      return (
        await prisma.sesionCapacitacion.updateMany({
          where: { id, updatedAt: leidoEn },
          data: { ...datos, historial: { push: cambios } },
        })
      ).count;
    }

    const previa = await prisma.sesionCapacitacion.findUnique({
      where: { id },
      select: { capacitadorId: true, inicio: true, fin: true },
    });
    if (!previa) return 0;

    const nuevoInicio = datos.inicio ?? previa.inicio;
    const nuevoFin = datos.fin ?? previa.fin;
    const cambiaHorarioReal =
      nuevoInicio.getTime() !== previa.inicio.getTime() ||
      nuevoFin.getTime() !== previa.fin.getTime();

    if (!previa.capacitadorId || !cambiaHorarioReal) {
      return (
        await prisma.sesionCapacitacion.updateMany({
          where: { id, updatedAt: leidoEn },
          data: { ...datos, historial: { push: cambios } },
        })
      ).count;
    }

    const capacitadorId = previa.capacitadorId;
    return ejecutarEnSeriePorCapacitador(capacitadorId, async () => {
      try {
        return await prisma.$transaction(async tx => {
          await tx.user.updateMany({
            where: { id: capacitadorId },
            data: { updatedAt: new Date() },
          });
          const otras = await tx.sesionCapacitacion.findMany({
            where: { capacitadorId, estado: 'PROGRAMADA' },
            select: { id: true, estado: true, inicio: true, fin: true },
          });
          const haySolape = otras.some(
            s =>
              s.id !== id &&
              s.estado === 'PROGRAMADA' &&
              seSolapanHorarios(nuevoInicio, nuevoFin, s.inicio, s.fin),
          );
          if (haySolape) return 0;
          return (
            await tx.sesionCapacitacion.updateMany({
              where: { id, updatedAt: leidoEn },
              data: { ...datos, historial: { push: cambios } },
            })
          ).count;
        });
      } catch (error) {
        if (esConflictoTransaccionPrisma(error)) return 0;
        throw error;
      }
    });
  },
  contarInscritosActivos: sesionId => prisma.inscripcionSesion.count({
    where: { sesionId, estado: 'ACTIVA' },
  }),
  buscarSolapeCapacitador: async (capacitadorId, excluirSesionId, inicio, fin) => {
    const sesiones = await listarSesionesAsignadasACapacitador(capacitadorId);
    const conflicto = sesiones.find(
      sesion =>
        sesion.id !== excluirSesionId &&
        sesion.estado === 'PROGRAMADA' &&
        seSolapanHorarios(inicio, fin, sesion.inicio, sesion.fin),
    );
    return conflicto
      ? {
          id: conflicto.id,
          titulo: conflicto.capacitacionTitulo,
          inicio: conflicto.inicio,
          fin: conflicto.fin,
        }
      : null;
  },
  cancelarAtomica: async (id, leidoEn, usuarioId, motivo, cambios) =>
    prisma.$transaction(async tx => {
      const actualizada = await tx.sesionCapacitacion.updateMany({
        where: { id, updatedAt: leidoEn, estado: 'PROGRAMADA' },
        data: { estado: 'CANCELADA', motivoCancelacion: motivo, inscritosActivos: 0, historial: { push: cambios } },
      });
      if (actualizada.count !== 1) return 0;
      await tx.inscripcionSesion.updateMany({
        where: { sesionId: id, estado: 'ACTIVA' },
        data: { estado: 'CANCELADA', canceladaEn: new Date(), canceladaPorId: usuarioId },
      });
      return 1;
    }),
};

export function listarCapacitacionesProgramables() {
  return prisma.capacitacion.findMany({ where: { estado: 'PUBLICADA', ambito: 'INTERNO' }, select: { id: true, titulo: true }, orderBy: { titulo: 'asc' } });
}

interface RegistroSesionConInscritos {
  id: string;
  capacitacionId: string;
  estado: string;
  inicio: Date;
  fin: Date;
  modalidad: string;
  lugar: string | null;
  enlace: string | null;
  capacitadorId: string | null;
  updatedAt: Date;
  capacitacion: { titulo: string };
  capacitador: { id: string; name: string | null; email: string } | null;
  inscripciones?: Array<{
    colaboradorId: string;
    colaborador: { nombre: string; email: string };
  }>;
}

function mapearSesionAsignable(registro: RegistroSesionConInscritos): SesionAsignable {
  const inscripciones = registro.inscripciones ?? [];
  return {
    id: registro.id,
    capacitacionId: registro.capacitacionId,
    capacitacionTitulo: registro.capacitacion.titulo,
    estado: registro.estado,
    inicio: registro.inicio,
    fin: registro.fin,
    modalidad: registro.modalidad,
    lugarOEnlace: registro.modalidad === 'VIRTUAL' ? registro.enlace : registro.lugar,
    capacitadorId: registro.capacitadorId,
    capacitadorNombre: registro.capacitador?.name || registro.capacitador?.email || null,
    inscritosActivos: inscripciones.map(inscripcion => ({
      id: inscripcion.colaboradorId,
      nombre: inscripcion.colaborador.nombre,
      email: inscripcion.colaborador.email,
    })),
    updatedAt: registro.updatedAt,
  };
}

export async function buscarSesionParaCapacitador(sesionId: string): Promise<SesionAsignable | null> {
  if (!REGEX_OBJECT_ID.test(sesionId)) return null;
  const encontrada = await prisma.sesionCapacitacion.findUnique({
    where: { id: sesionId },
    include: INCLUIR_SESION_CAPACITADOR,
  });
  return encontrada ? mapearSesionAsignable(encontrada) : null;
}

export async function listarSesionesAsignadasACapacitador(capacitadorId: string): Promise<SesionAsignable[]> {
  if (!REGEX_OBJECT_ID.test(capacitadorId)) return [];
  const registros = await prisma.sesionCapacitacion.findMany({
    where: { capacitadorId },
    orderBy: { inicio: 'asc' },
    include: INCLUIR_SESION_CAPACITADOR,
  });
  return registros.map(mapearSesionAsignable);
}

export async function guardarCapacitadorDeSesion(
  sesionId: string,
  capacitadorId: string,
  leidoEn?: Date,
  autorId = 'sistema',
  anterior = '',
): Promise<SesionAsignable> {
  if (!REGEX_OBJECT_ID.test(sesionId) || !REGEX_OBJECT_ID.test(capacitadorId)) {
    throw new ErrorCapacitadores('Identificador de sesión o capacitador inválido.', 400);
  }

  try {
    await prisma.$transaction(async tx => {
      const bloqueoCuenta = await tx.user.updateMany({
        where: { id: capacitadorId, activo: true, role: 'CAPACITADOR' },
        data: { updatedAt: new Date() },
      });
      if (bloqueoCuenta.count === 0) {
        throw new ErrorCapacitadores(
          'El responsable debe ser una cuenta activa con rol CAPACITADOR.',
          400,
        );
      }

      const sesionObjetivo = await tx.sesionCapacitacion.findUnique({
        where: { id: sesionId },
        include: { capacitacion: { select: { titulo: true } } },
      });
      if (!sesionObjetivo) {
        throw new ErrorCapacitadores('La sesión indicada no existe.', 404);
      }
      if (sesionObjetivo.estado !== 'PROGRAMADA') {
        throw new ErrorCapacitadores(
          'Solo se puede asignar un capacitador a una sesión en estado PROGRAMADA.',
          409,
        );
      }

      const sesionesProgramadas = await tx.sesionCapacitacion.findMany({
        where: { capacitadorId, estado: 'PROGRAMADA' },
        include: { capacitacion: { select: { titulo: true } } },
      });
      const conflicto = sesionesProgramadas.find(
        existente =>
          existente.id !== sesionId &&
          existente.estado === 'PROGRAMADA' &&
          seSolapanHorarios(
            sesionObjetivo.inicio,
            sesionObjetivo.fin,
            existente.inicio,
            existente.fin,
          ),
      );
      if (conflicto) {
        throw new ErrorCapacitadores(
          `El capacitador ya tiene asignada la sesión en conflicto "${conflicto.capacitacion.titulo}" (${conflicto.inicio.toISOString()} – ${conflicto.fin.toISOString()}).`,
          409,
          {
            id: conflicto.id,
            capacitacionTitulo: conflicto.capacitacion.titulo,
            inicio: conflicto.inicio.toISOString(),
            fin: conflicto.fin.toISOString(),
          },
        );
      }

      const marcaVersion = leidoEn ?? sesionObjetivo.updatedAt;
      const resultado = await tx.sesionCapacitacion.updateMany({
        where: {
          id: sesionId,
          estado: 'PROGRAMADA',
          ...(marcaVersion ? { updatedAt: marcaVersion } : {}),
        },
        data: {
          capacitadorId,
          historial: {
            push: [{ fecha: new Date(), usuarioId: autorId, campo: 'capacitadorId', anterior }],
          },
        },
      });
      if (resultado.count === 0) {
        throw new ErrorCapacitadores(
          'La sesión cambió mientras se asignaba el capacitador. Recarga e inténtalo nuevamente.',
          409,
        );
      }
    });
  } catch (error) {
    if (esConflictoTransaccionPrisma(error)) {
      throw new ErrorCapacitadores(
        'Conflicto de escritura concurrente al asignar el capacitador. Recarga e inténtalo nuevamente.',
        409,
      );
    }
    throw error;
  }

  const actualizada = await buscarSesionParaCapacitador(sesionId);
  if (!actualizada) {
    throw new ErrorCapacitadores('La sesión indicada no existe.', 404);
  }
  return actualizada;
}

// Al desactivar una cuenta (HU-024), desasigna solo sus sesiones PROGRAMADA aún no terminadas (fin > desactivadoEn),
// conservando la atribución histórica de las sesiones pasadas (ARQ-06, REQ-11).
export async function liberarSesionesFuturasDeCapacitador(
  capacitadorId: string,
  desactivadoEn: Date,
  cliente: {
    sesionCapacitacion?: Partial<Pick<typeof prisma.sesionCapacitacion, 'updateMany'>>;
  } = prisma,
): Promise<number> {
  if (!REGEX_OBJECT_ID.test(capacitadorId) || !cliente.sesionCapacitacion?.updateMany) return 0;
  const resultado = await cliente.sesionCapacitacion.updateMany({
    where: {
      capacitadorId,
      estado: 'PROGRAMADA',
      fin: { gt: desactivadoEn },
    },
    data: {
      capacitadorId: null,
      historial: {
        push: [
          {
            fecha: desactivadoEn,
            usuarioId: 'sistema-baja',
            campo: 'capacitadorId',
            anterior: capacitadorId,
          },
        ],
      },
    },
  });
  return resultado.count;
}
