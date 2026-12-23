import { prisma } from '@/lib/prisma';
import { ErrorCapacitadores, seSolapanHorarios, type SesionAsignable } from '@/lib/capacitadores';
import type { RepositorioSesiones, SesionRegistro } from '@/lib/sesiones-capacitacion';

const REGEX_OBJECT_ID = /^[a-f\d]{24}$/i;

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
  actualizar: async (id, leidoEn, datos, cambios) =>
    (await prisma.sesionCapacitacion.updateMany({ where: { id, updatedAt: leidoEn }, data: { ...datos, historial: { push: cambios } } })).count,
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

async function mapearSesionAsignable(registro: {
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
}): Promise<SesionAsignable> {
  const inscripciones = await prisma.inscripcionSesion.findMany({
    where: { sesionId: registro.id, estado: 'ACTIVA' },
    include: { colaborador: { select: { nombre: true, email: true } } },
    orderBy: { createdAt: 'asc' },
  });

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
    include: {
      capacitacion: { select: { titulo: true } },
      capacitador: { select: { id: true, name: true, email: true } },
    },
  });
  return encontrada ? await mapearSesionAsignable(encontrada) : null;
}

export async function listarSesionesAsignadasACapacitador(capacitadorId: string): Promise<SesionAsignable[]> {
  if (!REGEX_OBJECT_ID.test(capacitadorId)) return [];
  const registros = await prisma.sesionCapacitacion.findMany({
    where: { capacitadorId },
    orderBy: { inicio: 'asc' },
    include: {
      capacitacion: { select: { titulo: true } },
      capacitador: { select: { id: true, name: true, email: true } },
    },
  });
  return Promise.all(registros.map(registro => mapearSesionAsignable(registro)));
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
  const resultado = await prisma.sesionCapacitacion.updateMany({
    where: {
      id: sesionId,
      estado: 'PROGRAMADA',
      ...(leidoEn ? { updatedAt: leidoEn } : {}),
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
  const actualizada = await buscarSesionParaCapacitador(sesionId);
  if (!actualizada) {
    throw new ErrorCapacitadores('La sesión indicada no existe.', 404);
  }
  return actualizada;
}
