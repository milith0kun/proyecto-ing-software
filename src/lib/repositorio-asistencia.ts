import { prisma } from './prisma';
import type {
  AsistenciaRegistro,
  EstadoAsistencia,
  InscritoAsistenciaInfo,
  MiAsistenciaItem,
  RepositorioAsistencia,
  SesionAsistenciaInfo,
} from './asistencia';

function mapearAsistencia(
  asis: {
    id: string;
    inscripcionId: string;
    estado: string;
    registradoPorId: string;
    registradoEn: Date;
    historial: Array<{
      fecha: Date;
      registradoPorId: string;
      estadoAnterior: string;
      estadoNuevo: string;
    }>;
  } | null,
): AsistenciaRegistro | null {
  if (!asis) return null;
  return {
    id: asis.id,
    inscripcionId: asis.inscripcionId,
    estado: asis.estado as EstadoAsistencia,
    registradoPorId: asis.registradoPorId,
    registradoEn: asis.registradoEn,
    historial: asis.historial,
  };
}

/**
 * Adaptador Prisma/MongoDB para RepositorioAsistencia (Capa 4 — Adapter).
 */
export function crearRepositorioAsistenciaPrisma(): RepositorioAsistencia {
  return {
    async buscarSesionPorId(sesionId: string): Promise<SesionAsistenciaInfo | null> {
      const sesion = await prisma.sesionCapacitacion.findUnique({
        where: { id: sesionId },
        include: { capacitacion: { select: { titulo: true } } },
      });
      if (!sesion) return null;
      return {
        id: sesion.id,
        capacitacionTitulo: sesion.capacitacion.titulo,
        inicio: sesion.inicio,
        fin: sesion.fin,
        modalidad: sesion.modalidad,
        estado: sesion.estado,
        capacitadorId: sesion.capacitadorId,
      };
    },

    async buscarInscripcionPorId(inscripcionId: string): Promise<InscritoAsistenciaInfo | null> {
      const insc = await prisma.inscripcionSesion.findUnique({
        where: { id: inscripcionId },
        include: {
          colaborador: { select: { nombre: true, email: true, userId: true } },
          asistencia: true,
        },
      });
      if (!insc) return null;
      return {
        id: insc.id,
        sesionId: insc.sesionId,
        colaboradorId: insc.colaboradorId,
        usuarioId: insc.colaborador.userId,
        colaboradorNombre: insc.colaborador.nombre,
        colaboradorEmail: insc.colaborador.email,
        estado: insc.estado,
        asistencia: mapearAsistencia(insc.asistencia),
      };
    },

    async guardarAsistencia({ inscripcionId, estado, registradoPorId, registradoEn, cambio }) {
      const guardada = await prisma.asistenciaSesion.upsert({
        where: { inscripcionId },
        create: {
          inscripcionId,
          estado,
          registradoPorId,
          registradoEn,
          historial: cambio ? [cambio] : [],
        },
        update: {
          estado,
          registradoPorId,
          registradoEn,
          ...(cambio ? { historial: { push: cambio } } : {}),
        },
      });
      return mapearAsistencia(guardada)!;
    },

    async listarInscritosConAsistencia(sesionId: string): Promise<InscritoAsistenciaInfo[]> {
      const lista = await prisma.inscripcionSesion.findMany({
        where: { sesionId },
        include: {
          colaborador: { select: { nombre: true, email: true, userId: true } },
          asistencia: true,
        },
        orderBy: { createdAt: 'asc' },
      });
      return lista.map(insc => ({
        id: insc.id,
        sesionId: insc.sesionId,
        colaboradorId: insc.colaboradorId,
        usuarioId: insc.colaborador.userId,
        colaboradorNombre: insc.colaborador.nombre,
        colaboradorEmail: insc.colaborador.email,
        estado: insc.estado,
        asistencia: mapearAsistencia(insc.asistencia),
      }));
    },

    async listarAsistenciaPorUsuario(usuarioId: string): Promise<MiAsistenciaItem[]> {
      const colaborador = await prisma.colaborador.findUnique({
        where: { userId: usuarioId },
        select: { id: true },
      });
      if (!colaborador) return [];

      const inscripciones = await prisma.inscripcionSesion.findMany({
        where: { colaboradorId: colaborador.id, estado: 'ACTIVA' },
        include: {
          sesion: { include: { capacitacion: { select: { titulo: true } } } },
          asistencia: true,
        },
        orderBy: { sesion: { inicio: 'desc' } },
      });

      return inscripciones.map(insc => ({
        inscripcionId: insc.id,
        sesionId: insc.sesionId,
        capacitacionTitulo: insc.sesion.capacitacion.titulo,
        inicio: insc.sesion.inicio,
        fin: insc.sesion.fin,
        modalidad: insc.sesion.modalidad,
        estadoSesion: insc.sesion.estado,
        estadoAsistencia: (insc.asistencia?.estado as EstadoAsistencia) ?? 'SIN_MARCAR',
        registradoEn: insc.asistencia?.registradoEn ?? null,
      }));
    },

    async listarSesionesConAsistencias() {
      const sesiones = await prisma.sesionCapacitacion.findMany({
        include: {
          capacitacion: { select: { titulo: true } },
          inscripciones: {
            include: {
              colaborador: { select: { nombre: true, email: true, userId: true } },
              asistencia: true,
            },
          },
        },
        orderBy: { inicio: 'desc' },
      });

      return sesiones.map(s => ({
        id: s.id,
        capacitacionTitulo: s.capacitacion.titulo,
        inicio: s.inicio,
        fin: s.fin,
        modalidad: s.modalidad,
        estado: s.estado,
        capacitadorId: s.capacitadorId,
        inscripciones: s.inscripciones.map(insc => ({
          id: insc.id,
          sesionId: insc.sesionId,
          colaboradorId: insc.colaboradorId,
          usuarioId: insc.colaborador.userId,
          colaboradorNombre: insc.colaborador.nombre,
          colaboradorEmail: insc.colaborador.email,
          estado: insc.estado,
          asistencia: mapearAsistencia(insc.asistencia),
        })),
      }));
    },
  };
}
