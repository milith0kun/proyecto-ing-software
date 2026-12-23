export type EstadoAsistenciaDto = 'PRESENTE' | 'AUSENTE' | 'JUSTIFICADO';

export interface CambioAsistenciaDto {
  fecha: string;
  registradoPorId: string;
  estadoAnterior: string;
  estadoNuevo: string;
}

export interface AsistenciaRegistroDto {
  id: string;
  inscripcionId: string;
  estado: EstadoAsistenciaDto;
  registradoPorId: string;
  registradoEn: string;
  historial: CambioAsistenciaDto[];
}

export interface InscritoAsistenciaDto {
  id: string;
  sesionId: string;
  colaboradorId: string;
  colaboradorNombre: string;
  colaboradorEmail: string;
  estado: string;
  asistencia: AsistenciaRegistroDto | null;
}

export interface ResumenAsistenciaDto {
  inscritosActivos: number;
  presentes: number;
  ausentes: number;
  justificados: number;
  sinMarcar: number;
  porcentajeAsistencia: number;
  formula: string;
}

export interface NominaAsistenciaRespuestaDto {
  sesion: {
    id: string;
    capacitacionTitulo: string;
    inicio: string;
    fin: string;
    modalidad: string;
    estado: string;
  };
  inscritos: InscritoAsistenciaDto[];
  resumen: ResumenAsistenciaDto;
}

export interface MiAsistenciaItemDto {
  inscripcionId: string;
  sesionId: string;
  capacitacionTitulo: string;
  inicio: string;
  fin: string;
  modalidad: string;
  estadoSesion: string;
  estadoAsistencia: EstadoAsistenciaDto | 'SIN_MARCAR';
  registradoEn: string | null;
}

export interface ResumenSesionAdminDto extends ResumenAsistenciaDto {
  sesionId: string;
  capacitacionTitulo: string;
  inicio: string;
  fin: string;
  modalidad: string;
  estado: string;
}

async function leerJson<T>(respuesta: Response): Promise<T> {
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !cuerpo?.ok) {
    throw new Error(cuerpo?.error || 'No pudimos completar la operación.');
  }
  return cuerpo as T;
}

export async function obtenerNominaAsistenciaCliente(
  sesionId: string,
): Promise<NominaAsistenciaRespuestaDto> {
  const res = await fetch(`/api/sesiones/${encodeURIComponent(sesionId)}/asistencia`, {
    cache: 'no-store',
  });
  return leerJson<{ ok: true } & NominaAsistenciaRespuestaDto>(res);
}

export async function marcarAsistenciaCliente(
  sesionId: string,
  inscripcionId: string,
  estado: EstadoAsistenciaDto,
): Promise<AsistenciaRegistroDto> {
  const res = await fetch(`/api/sesiones/${encodeURIComponent(sesionId)}/asistencia`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inscripcionId, estado }),
  });
  const cuerpo = await leerJson<{ ok: true; datos: AsistenciaRegistroDto }>(res);
  return cuerpo.datos;
}

export async function obtenerMiAsistenciaCliente(): Promise<MiAsistenciaItemDto[]> {
  const res = await fetch('/api/colaborador/mi-asistencia', { cache: 'no-store' });
  const cuerpo = await leerJson<{ ok: true; datos: MiAsistenciaItemDto[] }>(res);
  return cuerpo.datos;
}

export async function obtenerResumenAsistenciaAdminCliente(): Promise<ResumenSesionAdminDto[]> {
  const res = await fetch('/api/admin/asistencia', { cache: 'no-store' });
  const cuerpo = await leerJson<{ ok: true; datos: ResumenSesionAdminDto[] }>(res);
  return cuerpo.datos;
}
