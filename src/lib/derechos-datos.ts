import { randomBytes } from 'node:crypto';

export const TIPOS_SOLICITUD_DERECHOS = ['RECTIFICACION', 'CANCELACION', 'OPOSICION'] as const;
export type TipoSolicitudDerechos = (typeof TIPOS_SOLICITUD_DERECHOS)[number];

export const ESTADOS_SOLICITUD_DERECHOS = ['PENDIENTE', 'ATENDIDA', 'RECHAZADA'] as const;
export type EstadoSolicitudDerechos = (typeof ESTADOS_SOLICITUD_DERECHOS)[number];

export const ESTADOS_RESOLUCION = ['ATENDIDA', 'RECHAZADA'] as const;
export type EstadoResolucion = (typeof ESTADOS_RESOLUCION)[number];

export const DIA_MS = 1000 * 60 * 60 * 24;
export const PLAZO_CONSERVACION_DIAS_POR_DEFECTO = 365;
export const MIN_DETALLE_SOLICITUD = 10;
export const MAX_DETALLE_SOLICITUD = 1000;
export const MIN_MOTIVO = 5;
export const MAX_MOTIVO = 500;

export type CodigoErrorDerechosDatos =
  | 'DATOS_INVALIDOS'
  | 'NO_AUTORIZADO'
  | 'PROHIBIDO'
  | 'NO_ENCONTRADO'
  | 'CONFLICTO';

export class ErrorDerechosDatos extends Error {
  constructor(
    message: string,
    public readonly codigo: CodigoErrorDerechosDatos,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ErrorDerechosDatos';
  }
}

export interface SolicitudDerechosRegistro {
  id: string;
  usuarioId: string;
  tipo: string;
  detalle: string;
  estado: string;
  motivoResolucion: string | null;
  resueltoPorId: string | null;
  resueltoEn: Date | null;
  createdAt: Date;
}

export interface SolicitudDerechosAdmin extends SolicitudDerechosRegistro {
  solicitanteNombre: string;
  solicitanteEmail: string;
  colaboradorEstado: string | null;
}

export interface ExpedienteUsuarioDatos {
  cuenta: {
    id: string;
    nombre: string | null;
    email: string;
    rol: string;
    activo: boolean;
    creadoEn: Date;
  };
  colaborador: {
    id: string;
    nombre: string;
    email: string;
    estado: string;
    puesto: string | null;
    rutaAsignada: string | null;
    progreso: number;
    desactivadoEn: Date | null;
    anonimizadoEn: Date | null;
  } | null;
  progresos: Array<{
    id: string;
    capacitacionId: string;
    capacitacionTitulo: string;
    estado: string;
    ultimoSlide: number;
    slidesConfirmados: number[];
    completadaEn: Date | null;
  }>;
  intentosMicrotest: Array<{
    id: string;
    evaluacionId: string;
    evaluacionTitulo: string;
    numero: number;
    aciertos: number;
    puntaje: number;
    aprobado: boolean;
    enviadoEn: Date;
  }>;
  aceptacionesAviso: Array<{
    id: string;
    version: string;
    aceptadoEn: Date;
  }>;
  inscripcionesSesion?: Array<{
    id: string;
    sesionId: string;
    capacitacionTitulo: string;
    inicio: Date;
    estadoInscripcion: string;
    estadoAsistencia: string | null;
    asistenciaRegistradaEn: Date | null;
  }>;
  solicitudesDerechos: SolicitudDerechosRegistro[];
}

export interface ColaboradorGestion {
  id: string;
  userId: string | null;
  nombre: string;
  email: string;
  estado: string;
  progreso: number;
  puestoNombre: string | null;
  rutaNombre: string | null;
  desactivadoEn: Date | null;
  motivoBaja: string | null;
  anonimizadoEn: Date | null;
  createdAt: Date;
}

export interface RepositorioDerechosDatos {
  obtenerExpedienteUsuario(usuarioId: string): Promise<ExpedienteUsuarioDatos | null>;
  crearSolicitud(datos: {
    usuarioId: string;
    tipo: TipoSolicitudDerechos;
    detalle: string;
    ahora: Date;
  }): Promise<SolicitudDerechosRegistro>;
  listarSolicitudesPorUsuario(usuarioId: string): Promise<SolicitudDerechosRegistro[]>;
  buscarSolicitudPorId(solicitudId: string): Promise<SolicitudDerechosRegistro | null>;
  listarSolicitudesAdmin(estado?: EstadoSolicitudDerechos): Promise<SolicitudDerechosAdmin[]>;
  resolverSolicitud(datos: {
    solicitudId: string;
    estado: EstadoResolucion;
    motivoResolucion: string;
    resueltoPorId: string;
    resueltoEn: Date;
  }): Promise<SolicitudDerechosRegistro | null>;
  buscarColaboradorPorId(colaboradorId: string): Promise<ColaboradorGestion | null>;
  listarColaboradoresGestion(): Promise<ColaboradorGestion[]>;
  desactivarColaborador(datos: {
    colaboradorId: string;
    motivoBaja: string;
    desactivadoEn: Date;
  }): Promise<ColaboradorGestion | null>;
  anonimizarColaborador(datos: {
    colaboradorId: string;
    nombreAnonimo: string;
    emailAnonimo: string;
    anonimizadoEn: Date;
  }): Promise<ColaboradorGestion | null>;
}

/**
 * Lee el plazo de conservación en días desde entorno (decisión D4).
 * Acepta enteros >= 0; si no está configurado o es inválido, usa el valor por defecto.
 */
export function obtenerPlazoConservacionDias(
  entorno: Record<string, string | undefined> = process.env,
): number {
  const bruto = entorno.PLAZO_CONSERVACION_DIAS?.trim();
  if (!bruto) return PLAZO_CONSERVACION_DIAS_POR_DEFECTO;
  if (!/^\d+$/.test(bruto)) return PLAZO_CONSERVACION_DIAS_POR_DEFECTO;
  const dias = Number.parseInt(bruto, 10);
  return Number.isSafeInteger(dias) && dias >= 0 ? dias : PLAZO_CONSERVACION_DIAS_POR_DEFECTO;
}

export function esObjectIdValido(valor: string): boolean {
  return /^[a-fA-F0-9]{24}$/.test(valor);
}

export function crearServicioDerechosDatos(repositorio: RepositorioDerechosDatos) {
  return {
    async obtenerMisDatos(usuarioSesionId: string, ahora = new Date()) {
      const expediente = await repositorio.obtenerExpedienteUsuario(usuarioSesionId);
      if (!expediente) {
        throw new ErrorDerechosDatos('No encontramos los datos de tu cuenta.', 'NO_ENCONTRADO', 404);
      }

      // Saneamiento explícito (CA-01): nunca exponer passwordHash ni tokens de activación.
      return {
        exportadoEn: ahora.toISOString(),
        cuenta: {
          id: expediente.cuenta.id,
          nombre: expediente.cuenta.nombre,
          email: expediente.cuenta.email,
          rol: expediente.cuenta.rol,
          activo: expediente.cuenta.activo,
          creadoEn: expediente.cuenta.creadoEn,
        },
        colaborador: expediente.colaborador
          ? {
              id: expediente.colaborador.id,
              nombre: expediente.colaborador.nombre,
              email: expediente.colaborador.email,
              estado: expediente.colaborador.estado,
              puesto: expediente.colaborador.puesto,
              rutaAsignada: expediente.colaborador.rutaAsignada,
              progreso: expediente.colaborador.progreso,
              desactivadoEn: expediente.colaborador.desactivadoEn,
              anonimizadoEn: expediente.colaborador.anonimizadoEn,
            }
          : null,
        progresos: expediente.progresos,
        intentosMicrotest: expediente.intentosMicrotest,
        aceptacionesAviso: expediente.aceptacionesAviso,
        inscripcionesSesion: expediente.inscripcionesSesion ?? [],
        solicitudesDerechos: expediente.solicitudesDerechos,
      };
    },

    async crearSolicitud(
      usuarioSesionId: string,
      entrada: { tipo?: unknown; detalle?: unknown },
      ahora = new Date(),
    ) {
      const tipo = typeof entrada.tipo === 'string' ? entrada.tipo.trim().toUpperCase() : '';
      if (!TIPOS_SOLICITUD_DERECHOS.includes(tipo as TipoSolicitudDerechos)) {
        throw new ErrorDerechosDatos(
          'Selecciona un tipo de solicitud válido: RECTIFICACION, CANCELACION u OPOSICION.',
          'DATOS_INVALIDOS',
          400,
        );
      }

      const detalle = typeof entrada.detalle === 'string' ? entrada.detalle.trim() : '';
      if (detalle.length < MIN_DETALLE_SOLICITUD || detalle.length > MAX_DETALLE_SOLICITUD) {
        throw new ErrorDerechosDatos(
          `El detalle de la solicitud debe tener entre ${MIN_DETALLE_SOLICITUD} y ${MAX_DETALLE_SOLICITUD} caracteres.`,
          'DATOS_INVALIDOS',
          400,
        );
      }

      return repositorio.crearSolicitud({
        usuarioId: usuarioSesionId,
        tipo: tipo as TipoSolicitudDerechos,
        detalle,
        ahora,
      });
    },

    async listarMisSolicitudes(usuarioSesionId: string) {
      return repositorio.listarSolicitudesPorUsuario(usuarioSesionId);
    },

    async obtenerSolicitudPropia(usuarioSesionId: string, solicitudId: string) {
      if (!esObjectIdValido(solicitudId)) {
        throw new ErrorDerechosDatos('Identificador de solicitud inválido.', 'DATOS_INVALIDOS', 400);
      }
      const solicitud = await repositorio.buscarSolicitudPorId(solicitudId);
      if (!solicitud) {
        throw new ErrorDerechosDatos('Solicitud no encontrada.', 'NO_ENCONTRADO', 404);
      }
      if (solicitud.usuarioId !== usuarioSesionId) {
        throw new ErrorDerechosDatos('No tienes permiso para acceder a esta solicitud.', 'PROHIBIDO', 403);
      }
      return solicitud;
    },

    async listarPanelAdmin(filtroEstado?: string) {
      const estadoSeguro =
        filtroEstado && ESTADOS_SOLICITUD_DERECHOS.includes(filtroEstado as EstadoSolicitudDerechos)
          ? (filtroEstado as EstadoSolicitudDerechos)
          : undefined;
      const [solicitudes, colaboradores] = await Promise.all([
        repositorio.listarSolicitudesAdmin(estadoSeguro),
        repositorio.listarColaboradoresGestion(),
      ]);
      return { solicitudes, colaboradores };
    },

    async resolverSolicitud(
      adminId: string,
      solicitudId: string,
      entrada: { estado?: unknown; motivoResolucion?: unknown },
      ahora = new Date(),
    ) {
      if (!esObjectIdValido(solicitudId)) {
        throw new ErrorDerechosDatos('Identificador de solicitud inválido.', 'DATOS_INVALIDOS', 400);
      }
      const estado = typeof entrada.estado === 'string' ? entrada.estado.trim().toUpperCase() : '';
      if (!ESTADOS_RESOLUCION.includes(estado as EstadoResolucion)) {
        throw new ErrorDerechosDatos(
          'El estado de resolución debe ser ATENDIDA o RECHAZADA.',
          'DATOS_INVALIDOS',
          400,
        );
      }

      const motivoResolucion =
        typeof entrada.motivoResolucion === 'string' ? entrada.motivoResolucion.trim() : '';
      if (motivoResolucion.length < MIN_MOTIVO || motivoResolucion.length > MAX_DETALLE_SOLICITUD) {
        throw new ErrorDerechosDatos(
          `El motivo de resolución debe tener entre ${MIN_MOTIVO} y ${MAX_DETALLE_SOLICITUD} caracteres.`,
          'DATOS_INVALIDOS',
          400,
        );
      }

      const existente = await repositorio.buscarSolicitudPorId(solicitudId);
      if (!existente) {
        throw new ErrorDerechosDatos('Solicitud no encontrada.', 'NO_ENCONTRADO', 404);
      }
      if (existente.estado !== 'PENDIENTE') {
        throw new ErrorDerechosDatos('La solicitud ya fue resuelta anteriormente.', 'CONFLICTO', 409);
      }

      const actualizada = await repositorio.resolverSolicitud({
        solicitudId,
        estado: estado as EstadoResolucion,
        motivoResolucion,
        resueltoPorId: adminId,
        resueltoEn: ahora,
      });
      if (!actualizada) {
        throw new ErrorDerechosDatos('La solicitud ya fue resuelta anteriormente.', 'CONFLICTO', 409);
      }
      return actualizada;
    },

    async darDeBajaColaborador(colaboradorId: string, motivoEntrada: unknown, ahora = new Date()) {
      if (!esObjectIdValido(colaboradorId)) {
        throw new ErrorDerechosDatos('Identificador de colaborador inválido.', 'DATOS_INVALIDOS', 400);
      }
      const motivoBaja = typeof motivoEntrada === 'string' ? motivoEntrada.trim() : '';
      if (motivoBaja.length < MIN_MOTIVO || motivoBaja.length > MAX_MOTIVO) {
        throw new ErrorDerechosDatos(
          `El motivo de baja debe tener entre ${MIN_MOTIVO} y ${MAX_MOTIVO} caracteres.`,
          'DATOS_INVALIDOS',
          400,
        );
      }

      const colaborador = await repositorio.buscarColaboradorPorId(colaboradorId);
      if (!colaborador) {
        throw new ErrorDerechosDatos('Colaborador no encontrado.', 'NO_ENCONTRADO', 404);
      }
      if (colaborador.estado === 'ANONIMIZADO') {
        throw new ErrorDerechosDatos(
          'El colaborador ya fue anonimizado de forma irreversible.',
          'CONFLICTO',
          409,
        );
      }
      if (colaborador.estado === 'DESACTIVADO') {
        throw new ErrorDerechosDatos('El colaborador ya se encuentra dado de baja.', 'CONFLICTO', 409);
      }

      const desactivado = await repositorio.desactivarColaborador({
        colaboradorId,
        motivoBaja,
        desactivadoEn: ahora,
      });
      if (!desactivado) {
        throw new ErrorDerechosDatos('No se pudo completar la baja del colaborador.', 'CONFLICTO', 409);
      }
      return desactivado;
    },

    async anonimizarColaborador(
      colaboradorId: string,
      ahora = new Date(),
      plazoConservacionDias = obtenerPlazoConservacionDias(),
    ) {
      if (!esObjectIdValido(colaboradorId)) {
        throw new ErrorDerechosDatos('Identificador de colaborador inválido.', 'DATOS_INVALIDOS', 400);
      }
      const colaborador = await repositorio.buscarColaboradorPorId(colaboradorId);
      if (!colaborador) {
        throw new ErrorDerechosDatos('Colaborador no encontrado.', 'NO_ENCONTRADO', 404);
      }
      if (colaborador.estado === 'ANONIMIZADO') {
        throw new ErrorDerechosDatos(
          'El colaborador ya fue anonimizado de forma irreversible.',
          'CONFLICTO',
          409,
        );
      }
      if (colaborador.estado !== 'DESACTIVADO' || !colaborador.desactivadoEn) {
        throw new ErrorDerechosDatos(
          'Solo se puede anonimizar a un colaborador que primero fue dado de baja (DESACTIVADO).',
          'CONFLICTO',
          409,
        );
      }

      const fechaHabilitadaMs =
        colaborador.desactivadoEn.getTime() + plazoConservacionDias * DIA_MS;
      if (ahora.getTime() < fechaHabilitadaMs) {
        const fechaIso = new Date(fechaHabilitadaMs).toISOString().slice(0, 10);
        throw new ErrorDerechosDatos(
          `Aún no se cumple el plazo de conservación (${plazoConservacionDias} días). Disponible a partir del ${fechaIso}.`,
          'CONFLICTO',
          409,
        );
      }

      const sufijo = randomBytes(8).toString('hex');
      const identificador = `anon-${sufijo}`;
      const nombreAnonimo = `Colaborador anonimizado (${identificador})`;
      const emailAnonimo = `${identificador}@anonimizado.cgb.invalid`;

      const anonimizado = await repositorio.anonimizarColaborador({
        colaboradorId,
        nombreAnonimo,
        emailAnonimo,
        anonimizadoEn: ahora,
      });
      if (!anonimizado) {
        throw new ErrorDerechosDatos('No se pudo completar la anonimización.', 'CONFLICTO', 409);
      }
      return anonimizado;
    },
  };
}
