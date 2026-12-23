import { prisma } from './prisma';
import { liberarSesionesFuturasDeCapacitador } from './repositorio-sesiones-capacitacion';
import type {
  ColaboradorGestion,
  EstadoResolucion,
  EstadoSolicitudDerechos,
  ExpedienteUsuarioDatos,
  RepositorioDerechosDatos,
  SolicitudDerechosAdmin,
  SolicitudDerechosRegistro,
  TipoSolicitudDerechos,
} from './derechos-datos';

function mapearColaboradorGestion(col: {
  id: string;
  userId: string | null;
  nombre: string;
  email: string;
  estado: string;
  progreso: number;
  desactivadoEn: Date | null;
  motivoBaja: string | null;
  anonimizadoEn: Date | null;
  createdAt: Date;
  puesto?: { nombre: string } | null;
  rutaOnboarding?: { titulo: string | null; nombre: string | null } | null;
}): ColaboradorGestion {
  return {
    id: col.id,
    userId: col.userId,
    nombre: col.nombre,
    email: col.email,
    estado: col.estado,
    progreso: col.progreso,
    puestoNombre: col.puesto?.nombre ?? null,
    rutaNombre: col.rutaOnboarding?.titulo ?? col.rutaOnboarding?.nombre ?? null,
    desactivadoEn: col.desactivadoEn,
    motivoBaja: col.motivoBaja,
    anonimizadoEn: col.anonimizadoEn,
    createdAt: col.createdAt,
  };
}

/**
 * Adaptador Prisma/MongoDB para RepositorioDerechosDatos (Capa 4 — Adapter).
 */
export function crearRepositorioDerechosDatosPrisma(): RepositorioDerechosDatos {
  return {
    async obtenerExpedienteUsuario(usuarioId: string): Promise<ExpedienteUsuarioDatos | null> {
      const usuario = await prisma.user.findUnique({
        where: { id: usuarioId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          activo: true,
          createdAt: true,
          colaborador: {
            select: {
              id: true,
              nombre: true,
              email: true,
              estado: true,
              progreso: true,
              desactivadoEn: true,
              anonimizadoEn: true,
              puesto: { select: { nombre: true } },
              rutaOnboarding: { select: { titulo: true, nombre: true } },
              inscripcionesSesion: {
                select: {
                  id: true,
                  sesionId: true,
                  estado: true,
                  sesion: {
                    select: {
                      inicio: true,
                      capacitacion: { select: { titulo: true } },
                    },
                  },
                  asistencia: {
                    select: {
                      estado: true,
                      registradoEn: true,
                    },
                  },
                },
                orderBy: { createdAt: 'desc' },
              },
            },
          },
          progresos: {
            select: {
              id: true,
              capacitacionId: true,
              estado: true,
              ultimoSlide: true,
              slidesConfirmados: true,
              completadaEn: true,
              capacitacion: { select: { titulo: true } },
            },
            orderBy: { updatedAt: 'desc' },
          },
          intentosEvaluacion: {
            select: {
              id: true,
              evaluacionId: true,
              numero: true,
              aciertos: true,
              puntaje: true,
              aprobado: true,
              enviadoEn: true,
              evaluacion: { select: { titulo: true } },
            },
            orderBy: { enviadoEn: 'desc' },
          },
          aceptacionesAviso: {
            select: { id: true, version: true, aceptadoEn: true },
            orderBy: { aceptadoEn: 'desc' },
          },
          solicitudesDatos: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!usuario) return null;

      return {
        cuenta: {
          id: usuario.id,
          nombre: usuario.name,
          email: usuario.email,
          rol: usuario.role,
          activo: usuario.activo,
          creadoEn: usuario.createdAt,
        },
        colaborador: usuario.colaborador
          ? {
              id: usuario.colaborador.id,
              nombre: usuario.colaborador.nombre,
              email: usuario.colaborador.email,
              estado: usuario.colaborador.estado,
              puesto: usuario.colaborador.puesto?.nombre ?? null,
              rutaAsignada:
                usuario.colaborador.rutaOnboarding?.titulo ??
                usuario.colaborador.rutaOnboarding?.nombre ??
                null,
              progreso: usuario.colaborador.progreso,
              desactivadoEn: usuario.colaborador.desactivadoEn,
              anonimizadoEn: usuario.colaborador.anonimizadoEn,
            }
          : null,
        progresos: usuario.progresos.map(p => ({
          id: p.id,
          capacitacionId: p.capacitacionId,
          capacitacionTitulo: p.capacitacion.titulo,
          estado: p.estado,
          ultimoSlide: p.ultimoSlide,
          slidesConfirmados: p.slidesConfirmados,
          completadaEn: p.completadaEn,
        })),
        intentosMicrotest: usuario.intentosEvaluacion.map(i => ({
          id: i.id,
          evaluacionId: i.evaluacionId,
          evaluacionTitulo: i.evaluacion.titulo,
          numero: i.numero,
          aciertos: i.aciertos,
          puntaje: i.puntaje,
          aprobado: i.aprobado,
          enviadoEn: i.enviadoEn,
        })),
        aceptacionesAviso: usuario.aceptacionesAviso,
        inscripcionesSesion: (usuario.colaborador?.inscripcionesSesion ?? []).map(insc => ({
          id: insc.id,
          sesionId: insc.sesionId,
          capacitacionTitulo: insc.sesion.capacitacion.titulo,
          inicio: insc.sesion.inicio,
          estadoInscripcion: insc.estado,
          estadoAsistencia: insc.asistencia?.estado ?? null,
          asistenciaRegistradaEn: insc.asistencia?.registradoEn ?? null,
        })),
        solicitudesDerechos: usuario.solicitudesDatos,
      };
    },

    async crearSolicitud({
      usuarioId,
      tipo,
      detalle,
      ahora,
    }: {
      usuarioId: string;
      tipo: TipoSolicitudDerechos;
      detalle: string;
      ahora: Date;
    }): Promise<SolicitudDerechosRegistro> {
      return prisma.solicitudDerechos.create({
        data: {
          usuarioId,
          tipo,
          detalle,
          estado: 'PENDIENTE',
          createdAt: ahora,
        },
      });
    },

    async listarSolicitudesPorUsuario(usuarioId: string): Promise<SolicitudDerechosRegistro[]> {
      return prisma.solicitudDerechos.findMany({
        where: { usuarioId },
        orderBy: { createdAt: 'desc' },
      });
    },

    async buscarSolicitudPorId(solicitudId: string): Promise<SolicitudDerechosRegistro | null> {
      return prisma.solicitudDerechos.findUnique({ where: { id: solicitudId } });
    },

    async listarSolicitudesAdmin(estado?: EstadoSolicitudDerechos): Promise<SolicitudDerechosAdmin[]> {
      const filas = await prisma.solicitudDerechos.findMany({
        where: estado ? { estado } : undefined,
        include: {
          usuario: {
            select: {
              name: true,
              email: true,
              colaborador: { select: { estado: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return filas.map(f => ({
        id: f.id,
        usuarioId: f.usuarioId,
        tipo: f.tipo,
        detalle: f.detalle,
        estado: f.estado,
        motivoResolucion: f.motivoResolucion,
        resueltoPorId: f.resueltoPorId,
        resueltoEn: f.resueltoEn,
        createdAt: f.createdAt,
        solicitanteNombre: f.usuario.name ?? 'Sin nombre',
        solicitanteEmail: f.usuario.email,
        colaboradorEstado: f.usuario.colaborador?.estado ?? null,
      }));
    },

    async resolverSolicitud({
      solicitudId,
      estado,
      motivoResolucion,
      resueltoPorId,
      resueltoEn,
    }: {
      solicitudId: string;
      estado: EstadoResolucion;
      motivoResolucion: string;
      resueltoPorId: string;
      resueltoEn: Date;
    }): Promise<SolicitudDerechosRegistro | null> {
      const actualizado = await prisma.solicitudDerechos.updateMany({
        where: { id: solicitudId, estado: 'PENDIENTE' },
        data: { estado, motivoResolucion, resueltoPorId, resueltoEn },
      });
      if (actualizado.count !== 1) return null;
      return prisma.solicitudDerechos.findUnique({ where: { id: solicitudId } });
    },

    async buscarColaboradorPorId(colaboradorId: string): Promise<ColaboradorGestion | null> {
      const col = await prisma.colaborador.findUnique({
        where: { id: colaboradorId },
        include: {
          puesto: { select: { nombre: true } },
          rutaOnboarding: { select: { titulo: true, nombre: true } },
        },
      });
      return col ? mapearColaboradorGestion(col) : null;
    },

    async listarColaboradoresGestion(): Promise<ColaboradorGestion[]> {
      const lista = await prisma.colaborador.findMany({
        include: {
          puesto: { select: { nombre: true } },
          rutaOnboarding: { select: { titulo: true, nombre: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
      return lista.map(mapearColaboradorGestion);
    },

    async desactivarColaborador({ colaboradorId, motivoBaja, desactivadoEn }) {
      const resultado = await prisma.$transaction(async tx => {
        const col = await tx.colaborador.findUnique({ where: { id: colaboradorId } });
        if (!col || col.estado === 'DESACTIVADO' || col.estado === 'ANONIMIZADO') return null;

        const actualizado = await tx.colaborador.update({
          where: { id: colaboradorId },
          data: {
            estado: 'DESACTIVADO',
            desactivadoEn,
            motivoBaja,
            tokenActivacion: null,
            tokenExpiraEn: null,
          },
          include: {
            puesto: { select: { nombre: true } },
            rutaOnboarding: { select: { titulo: true, nombre: true } },
          },
        });

        if (col.userId) {
          await tx.user.update({
            where: { id: col.userId },
            data: { activo: false },
          });
          if (tx.user.updateMany) {
            await tx.user.updateMany({
              where: { id: col.userId, role: 'CAPACITADOR' },
              data: { role: 'COLABORADOR' },
            });
          }
          await liberarSesionesFuturasDeCapacitador(col.userId, desactivadoEn, tx);
          await tx.sesion.deleteMany({
            where: { usuarioId: col.userId },
          });
        }

        // Solo las sesiones por empezar: las pasadas son historial (HU-024 CA-04).
        const inscripcionesActivas = await tx.inscripcionSesion.findMany({
          where: { colaboradorId, estado: 'ACTIVA', sesion: { inicio: { gt: desactivadoEn } } },
          select: { id: true, sesionId: true },
        });
        if (inscripcionesActivas.length > 0) {
          await tx.inscripcionSesion.updateMany({
            where: { id: { in: inscripcionesActivas.map(inscripcion => inscripcion.id) }, estado: 'ACTIVA' },
            data: { estado: 'CANCELADA', canceladaEn: desactivadoEn, canceladaPorId: null },
          });
          const conteoPorSesion = new Map<string, number>();
          for (const inscripcion of inscripcionesActivas) {
            conteoPorSesion.set(inscripcion.sesionId, (conteoPorSesion.get(inscripcion.sesionId) ?? 0) + 1);
          }
          for (const [sesionId, cantidad] of conteoPorSesion) {
            const sesion = await tx.sesionCapacitacion.findUnique({
              where: { id: sesionId },
              select: { inscritosActivos: true },
            });
            if (sesion) {
              await tx.sesionCapacitacion.update({
                where: { id: sesionId },
                data: { inscritosActivos: Math.max(0, sesion.inscritosActivos - cantidad) },
              });
            }
          }
        }

        return actualizado;
      });
      return resultado ? mapearColaboradorGestion(resultado) : null;
    },

    async anonimizarColaborador({ colaboradorId, nombreAnonimo, emailAnonimo, anonimizadoEn }) {
      const resultado = await prisma.$transaction(async tx => {
        const col = await tx.colaborador.findUnique({ where: { id: colaboradorId } });
        if (!col || col.estado !== 'DESACTIVADO') return null;

        const actualizado = await tx.colaborador.update({
          where: { id: colaboradorId },
          data: {
            nombre: nombreAnonimo,
            email: emailAnonimo,
            estado: 'ANONIMIZADO',
            anonimizadoEn,
            motivoBaja: '[Anonimizado]',
            tokenActivacion: null,
            tokenExpiraEn: null,
          },
          include: {
            puesto: { select: { nombre: true } },
            rutaOnboarding: { select: { titulo: true, nombre: true } },
          },
        });

        if (col.userId) {
          await tx.user.update({
            where: { id: col.userId },
            data: {
              name: nombreAnonimo,
              email: emailAnonimo,
              activo: false,
              passwordHash: null,
            },
          });
          await tx.solicitudDerechos.updateMany({
            where: { usuarioId: col.userId },
            data: {
              detalle: '[Anonimizado]',
              motivoResolucion: '[Anonimizado]',
            },
          });
          await tx.sesion.deleteMany({
            where: { usuarioId: col.userId },
          });
        }

        return actualizado;
      });
      return resultado ? mapearColaboradorGestion(resultado) : null;
    },
  };
}
