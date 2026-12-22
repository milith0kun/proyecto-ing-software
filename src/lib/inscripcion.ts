export class InscripcionError extends Error {
  status: number;
  detalles?: Record<string, string>;
  constructor(mensaje: string, status = 409, detalles?: Record<string, string>) {
    super(mensaje);
    this.status = status;
    this.detalles = detalles;
  }
}

export interface InscripcionRegistro {
  id: string;
  sesionId: string;
  colaboradorId: string;
  estado: 'ACTIVA' | 'CANCELADA';
  canceladaEn: Date | null;
  canceladaPorId: string | null;
  canceladaPor?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SesionInscribible {
  id: string;
  estado: string;
  inicioEn?: Date | null;
  inicio?: Date | null;
  cupo: number;
}

export interface ColaboradorInscribible {
  id: string;
  nombre: string;
  email: string;
  estado: string;
}

export function obtenerCupoLibre(sesion: { cupo: number }, inscripciones: Array<{ estado: string }>) {
  const activas = inscripciones.filter(inscripcion => inscripcion.estado === 'ACTIVA').length;
  return Math.max(0, sesion.cupo - activas);
}

export function inscribirColaborador({
  sesion,
  colaborador,
  inscripciones,
  ahora = new Date(),
}: {
  sesion: SesionInscribible;
  colaborador: ColaboradorInscribible | null;
  inscripciones: InscripcionRegistro[];
  ahora?: Date;
}) {
  if (!colaborador) throw new InscripcionError('El colaborador no existe.', 404);
  if (colaborador.estado !== 'ACTIVO') throw new InscripcionError('El colaborador no está activo.', 409);
  if (sesion.estado !== 'PROGRAMADA') throw new InscripcionError('La sesión no admite inscripciones.', 409);
  const inicio = sesion.inicioEn ?? sesion.inicio ?? null;
  if (inicio && inicio <= ahora) throw new InscripcionError('La sesión ya inició.', 409);

  const existente = inscripciones.find(inscripcion => inscripcion.colaboradorId === colaborador.id);
  if (existente?.estado === 'ACTIVA') throw new InscripcionError('El colaborador ya está inscrito en la sesión.', 409);

  const libre = obtenerCupoLibre(sesion, inscripciones);
  if (libre < 1) throw new InscripcionError('La sesión no tiene cupo disponible.', 409);

  const ahoraRegistro = new Date(ahora);
  const inscripcion: InscripcionRegistro = existente
    ? {
        ...existente,
        estado: 'ACTIVA',
        canceladaEn: null,
        canceladaPorId: null,
        canceladaPor: null,
        updatedAt: ahoraRegistro,
      }
    : {
        id: `inscripcion-${inscripciones.length + 1}`,
        sesionId: sesion.id,
        colaboradorId: colaborador.id,
        estado: 'ACTIVA',
        canceladaEn: null,
        canceladaPorId: null,
        canceladaPor: null,
        createdAt: ahoraRegistro,
        updatedAt: ahoraRegistro,
      };

  return { inscripcion, cupoLibre: Math.max(0, libre - 1) };
}

export function cancelarInscripcion({
  inscripcion,
  sesion,
  administradorId,
  ahora = new Date(),
}: {
  inscripcion: InscripcionRegistro;
  sesion: SesionInscribible;
  administradorId: string;
  ahora?: Date;
}) {
  const inicio = sesion.inicioEn ?? sesion.inicio ?? null;
  if (inicio && inicio <= ahora) throw new InscripcionError('La sesión ya inició.', 409);
  if (inscripcion.estado !== 'ACTIVA') throw new InscripcionError('La inscripción ya está cancelada.', 409);

  const cancelada = {
    ...inscripcion,
    estado: 'CANCELADA' as const,
    canceladaEn: new Date(ahora),
    canceladaPorId: administradorId,
    canceladaPor: administradorId,
    updatedAt: new Date(ahora),
  };
  return { inscripcion: cancelada, cupoLibre: Math.max(0, sesion.cupo - 0) };
}
