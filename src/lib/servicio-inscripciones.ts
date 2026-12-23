import {
  buscarSesionInscribible,
  listarInscripciones,
  inscribirInscripcionAtomica,
  cancelarInscripcionAtomica,
} from '@/lib/repositorio-inscripciones';
import { InscripcionError } from '@/lib/inscripcion-error';

export async function inscribirColaboradorEnSesion(sesionId: string, colaboradorId: string) {
  return inscribirInscripcionAtomica(sesionId, colaboradorId);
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

export async function cancelarInscripcionDeSesion(sesionId: string, inscripcionId: string, administradorId: string) {
  return cancelarInscripcionAtomica(sesionId, inscripcionId, administradorId);
}
