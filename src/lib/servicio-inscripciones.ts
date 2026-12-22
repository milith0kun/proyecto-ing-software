import {
  buscarColaboradorInscribible,
  buscarInscripcionPorColaborador,
  buscarInscripcionPorId,
  buscarSesionInscribible,
  contarInscripcionesActivas,
  crearInscripcion,
  cancelarInscripcionPorId,
  listarInscripciones,
  reactivarInscripcion,
} from '@/lib/repositorio-inscripciones';
import { InscripcionError, inscribirColaborador, cancelarInscripcion } from '@/lib/inscripcion';

export async function inscribirColaboradorEnSesion(sesionId: string, colaboradorId: string, ahora = new Date()) {
  const sesion = await buscarSesionInscribible(sesionId);
  if (!sesion) throw new InscripcionError('Sesión no encontrada.', 404);
  const colaborador = await buscarColaboradorInscribible(colaboradorId);
  const existentes = await listarInscripciones(sesionId);

  const resultado = inscribirColaborador({
    sesion: { ...sesion, inicioEn: sesion.inicio },
    colaborador,
    inscripciones: existentes.map(item => ({
      id: item.id,
      sesionId: item.sesionId,
      colaboradorId: item.colaboradorId,
      estado: item.estado as 'ACTIVA' | 'CANCELADA',
      canceladaEn: item.canceladaEn,
      canceladaPorId: item.canceladaPorId,
    })),
    ahora,
  });

  const existente = await buscarInscripcionPorColaborador(sesionId, colaboradorId);
  let inscrita;
  if (existente) {
    inscrita = await reactivarInscripcion(existente.id);
  } else {
    try {
      inscrita = await crearInscripcion(sesionId, colaboradorId);
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && (error as { code?: string }).code === 'P2002') {
        throw new InscripcionError('El cupo o inscripción cambió mientras se procesaba. Inténtalo nuevamente.', 409);
      }
      throw error;
    }
  }

  const activas = await contarInscripcionesActivas(sesionId);
  if (activas > sesion.cupo) {
    throw new InscripcionError('La sesión no tiene cupo disponible.', 409);
  }
  return { inscripcion: inscrita, cupoLibre: Math.max(0, sesion.cupo - activas) };
}

export async function listarInscripcionesDeSesion(sesionId: string) {
  const sesion = await buscarSesionInscribible(sesionId);
  if (!sesion) throw new InscripcionError('Sesión no encontrada.', 404);
  const inscripciones = await listarInscripciones(sesionId);
  return inscripciones
    .filter(inscripcion => inscripcion.estado === 'ACTIVA')
    .map(inscripcion => ({
      id: inscripcion.id,
      colaboradorId: inscripcion.colaboradorId,
      nombre: inscripcion.colaborador.nombre,
      email: inscripcion.colaborador.email,
      estado: inscripcion.estado,
    }));
}

export async function cancelarInscripcionDeSesion(sesionId: string, inscripcionId: string, administradorId: string, ahora = new Date()) {
  const sesion = await buscarSesionInscribible(sesionId);
  if (!sesion) throw new InscripcionError('Sesión no encontrada.', 404);
  const inscripcion = await buscarInscripcionPorId(inscripcionId);
  if (!inscripcion || inscripcion.sesionId !== sesionId) throw new InscripcionError('Inscripción no encontrada.', 404);

  const resultado = cancelarInscripcion({
    inscripcion: {
      id: inscripcion.id,
      sesionId: inscripcion.sesionId,
      colaboradorId: inscripcion.colaboradorId,
      estado: inscripcion.estado as 'ACTIVA' | 'CANCELADA',
      canceladaEn: inscripcion.canceladaEn,
      canceladaPorId: inscripcion.canceladaPorId,
      canceladaPor: inscripcion.canceladaPorId,
    },
    sesion: { ...sesion, inicioEn: sesion.inicio },
    administradorId,
    ahora,
  });
  const actualizada = await cancelarInscripcionPorId(inscripcionId, administradorId);
  const activas = await contarInscripcionesActivas(sesionId);
  return { inscripcion: actualizada, cupoLibre: Math.max(0, sesion.cupo - activas) };
}
