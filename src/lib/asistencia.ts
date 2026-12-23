export const ESTADOS_ASISTENCIA = ['PRESENTE', 'AUSENTE', 'JUSTIFICADO'] as const;
export type EstadoAsistencia = (typeof ESTADOS_ASISTENCIA)[number];

export const FORMULA_ASISTENCIA = 'presentes ÷ inscritos activos × 100 (redondeado al entero)';

export type CodigoErrorAsistencia =
  | 'DATOS_INVALIDOS'
  | 'PROHIBIDO'
  | 'NO_ENCONTRADO'
  | 'CONFLICTO';

export class ErrorAsistencia extends Error {
  constructor(
    message: string,
    public readonly codigo: CodigoErrorAsistencia,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ErrorAsistencia';
  }
}

export interface CambioAsistenciaRegistro {
  fecha: Date;
  registradoPorId: string;
  estadoAnterior: string;
  estadoNuevo: string;
}

export interface AsistenciaRegistro {
  id: string;
  inscripcionId: string;
  estado: EstadoAsistencia;
  registradoPorId: string;
  registradoEn: Date;
  historial: CambioAsistenciaRegistro[];
}

export interface SesionAsistenciaInfo {
  id: string;
  capacitacionTitulo: string;
  inicio: Date;
  fin: Date;
  modalidad: string;
  estado: string;
  capacitadorId: string | null;
}

export interface InscritoAsistenciaInfo {
  id: string;
  sesionId: string;
  colaboradorId: string;
  usuarioId: string | null;
  colaboradorNombre: string;
  colaboradorEmail: string;
  estado: string;
  asistencia: AsistenciaRegistro | null;
}

export interface MiAsistenciaItem {
  inscripcionId: string;
  sesionId: string;
  capacitacionTitulo: string;
  inicio: Date;
  fin: Date;
  modalidad: string;
  estadoSesion: string;
  estadoAsistencia: EstadoAsistencia | 'SIN_MARCAR';
  registradoEn: Date | null;
}

export interface ResumenAsistenciaCalculado {
  inscritosActivos: number;
  presentes: number;
  ausentes: number;
  justificados: number;
  sinMarcar: number;
  porcentajeAsistencia: number;
  formula: string;
}

export interface ResumenAsistenciaSesion extends ResumenAsistenciaCalculado {
  sesionId: string;
  capacitacionTitulo: string;
  inicio: Date;
  fin: Date;
  modalidad: string;
  estado: string;
}

export interface RepositorioAsistencia {
  buscarSesionPorId(sesionId: string): Promise<SesionAsistenciaInfo | null>;
  buscarInscripcionPorId(inscripcionId: string): Promise<InscritoAsistenciaInfo | null>;
  guardarAsistencia(datos: {
    inscripcionId: string;
    estado: EstadoAsistencia;
    registradoPorId: string;
    registradoEn: Date;
    historial: CambioAsistenciaRegistro[];
  }): Promise<AsistenciaRegistro>;
  listarInscritosConAsistencia(sesionId: string): Promise<InscritoAsistenciaInfo[]>;
  listarAsistenciaPorUsuario(usuarioId: string): Promise<MiAsistenciaItem[]>;
  listarSesionesConAsistencias(): Promise<
    Array<SesionAsistenciaInfo & { inscripciones: InscritoAsistenciaInfo[] }>
  >;
}

export function esObjectIdValido(valor: string): boolean {
  return /^[a-fA-F0-9]{24}$/.test(valor);
}

/**
 * Fórmula oficial CA-05:
 * porcentaje = presentes ÷ inscritos activos × 100, redondeado al entero; sin inscritos = 0 %.
 */
export function calcularResumenAsistencia(
  inscripciones: Array<{ estado: string; asistencia: { estado: string } | null }>,
): ResumenAsistenciaCalculado {
  const activas = inscripciones.filter(item => item.estado === 'ACTIVA');
  const inscritosActivos = activas.length;
  let presentes = 0;
  let ausentes = 0;
  let justificados = 0;
  let sinMarcar = 0;

  for (const inscrito of activas) {
    const est = inscrito.asistencia?.estado;
    if (est === 'PRESENTE') presentes += 1;
    else if (est === 'AUSENTE') ausentes += 1;
    else if (est === 'JUSTIFICADO') justificados += 1;
    else sinMarcar += 1;
  }

  const porcentajeAsistencia =
    inscritosActivos === 0 ? 0 : Math.round((presentes / inscritosActivos) * 100);

  return {
    inscritosActivos,
    presentes,
    ausentes,
    justificados,
    sinMarcar,
    porcentajeAsistencia,
    formula: FORMULA_ASISTENCIA,
  };
}

export function crearServicioAsistencia(repositorio: RepositorioAsistencia) {
  return {
    async marcarAsistencia(
      capacitadorId: string,
      sesionId: string,
      inscripcionId: string,
      estadoEntrada: unknown,
      ahora = new Date(),
    ): Promise<AsistenciaRegistro> {
      if (!esObjectIdValido(sesionId) || !esObjectIdValido(inscripcionId)) {
        throw new ErrorAsistencia(
          'Identificador de sesión o inscripción inválido.',
          'DATOS_INVALIDOS',
          400,
        );
      }

      const estado =
        typeof estadoEntrada === 'string' ? estadoEntrada.trim().toUpperCase() : '';
      if (!ESTADOS_ASISTENCIA.includes(estado as EstadoAsistencia)) {
        throw new ErrorAsistencia(
          'Estado de asistencia inválido. Usa PRESENTE, AUSENTE o JUSTIFICADO.',
          'DATOS_INVALIDOS',
          400,
        );
      }

      const sesion = await repositorio.buscarSesionPorId(sesionId);
      if (!sesion) {
        throw new ErrorAsistencia('Sesión no encontrada.', 'NO_ENCONTRADO', 404);
      }

      // CA-03: solo el capacitador asignado a esa sesión puede marcar asistencia
      if (!sesion.capacitadorId || sesion.capacitadorId !== capacitadorId) {
        throw new ErrorAsistencia(
          'Solo el capacitador asignado a esta sesión puede marcar la asistencia.',
          'PROHIBIDO',
          403,
        );
      }

      if (sesion.estado === 'CANCELADA') {
        throw new ErrorAsistencia(
          'No se puede registrar asistencia en una sesión cancelada.',
          'CONFLICTO',
          409,
        );
      }

      // CA-01: la sesión debe haber iniciado (ahora >= inicio)
      if (ahora.getTime() < sesion.inicio.getTime()) {
        throw new ErrorAsistencia(
          'La sesión aún no ha iniciado; no se puede marcar asistencia todavía.',
          'CONFLICTO',
          409,
        );
      }

      const inscripcion = await repositorio.buscarInscripcionPorId(inscripcionId);
      if (!inscripcion || inscripcion.sesionId !== sesionId) {
        throw new ErrorAsistencia(
          'La inscripción no pertenece a esta sesión.',
          'NO_ENCONTRADO',
          404,
        );
      }

      if (inscripcion.estado !== 'ACTIVA') {
        throw new ErrorAsistencia(
          'Solo se puede marcar asistencia a colaboradores con inscripción ACTIVA.',
          'CONFLICTO',
          409,
        );
      }

      const existente = inscripcion.asistencia;
      const historial = existente ? [...existente.historial] : [];

      // CA-02: si cambia un valor previo, conservar el anterior en el historial con fecha y autor
      if (existente && existente.estado !== estado) {
        historial.push({
          fecha: ahora,
          registradoPorId: capacitadorId,
          estadoAnterior: existente.estado,
          estadoNuevo: estado,
        });
      }

      return repositorio.guardarAsistencia({
        inscripcionId,
        estado: estado as EstadoAsistencia,
        registradoPorId: capacitadorId,
        registradoEn: ahora,
        historial,
      });
    },

    async consultarNominaSesion(
      usuario: { id: string; role: string },
      sesionId: string,
    ): Promise<{
      sesion: SesionAsistenciaInfo;
      inscritos: InscritoAsistenciaInfo[];
      resumen: ResumenAsistenciaCalculado;
    }> {
      if (!esObjectIdValido(sesionId)) {
        throw new ErrorAsistencia('Identificador de sesión inválido.', 'DATOS_INVALIDOS', 400);
      }
      const sesion = await repositorio.buscarSesionPorId(sesionId);
      if (!sesion) {
        throw new ErrorAsistencia('Sesión no encontrada.', 'NO_ENCONTRADO', 404);
      }

      if (usuario.role === 'CAPACITADOR' && sesion.capacitadorId !== usuario.id) {
        throw new ErrorAsistencia(
          'No tienes permiso para consultar la asistencia de esta sesión.',
          'PROHIBIDO',
          403,
        );
      }
      if (usuario.role !== 'CAPACITADOR' && usuario.role !== 'ADMINISTRADOR') {
        throw new ErrorAsistencia(
          'No tienes permiso para consultar la asistencia de esta sesión.',
          'PROHIBIDO',
          403,
        );
      }

      const inscritos = await repositorio.listarInscritosConAsistencia(sesionId);
      const activos = inscritos.filter(i => i.estado === 'ACTIVA');
      const resumen = calcularResumenAsistencia(inscritos);
      return { sesion, inscritos: activos, resumen };
    },

    async consultarMiAsistencia(usuarioId: string): Promise<MiAsistenciaItem[]> {
      return repositorio.listarAsistenciaPorUsuario(usuarioId);
    },

    async listarResumenesAdmin(): Promise<ResumenAsistenciaSesion[]> {
      const sesiones = await repositorio.listarSesionesConAsistencias();
      return sesiones.map(sesion => ({
        sesionId: sesion.id,
        capacitacionTitulo: sesion.capacitacionTitulo,
        inicio: sesion.inicio,
        fin: sesion.fin,
        modalidad: sesion.modalidad,
        estado: sesion.estado,
        ...calcularResumenAsistencia(sesion.inscripciones),
      }));
    },
  };
}
