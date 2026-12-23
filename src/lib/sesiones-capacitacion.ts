// Sesiones de capacitación (HU-016): reglas y casos de uso, sin HTTP ni Prisma.
export type Modalidad = 'PRESENCIAL' | 'VIRTUAL';
export interface DatosSesion { inicio: Date; fin: Date; modalidad: Modalidad; lugar: string | null; enlace: string | null; cupo: number }
export interface Cambio { fecha: Date; usuarioId: string; campo: string; anterior: string }
export interface SesionRegistro extends DatosSesion { id: string; capacitacionId: string; estado: string; updatedAt: Date; capacitadorId?: string | null }

export interface RepositorioSesiones {
  buscarCapacitacion(id: string): Promise<{ estado: string; ambito: string } | null>;
  buscar(id: string): Promise<SesionRegistro | null>;
  listar(): Promise<unknown[]>;
  crear(datos: DatosSesion & { capacitacionId: string; estado: string }): Promise<unknown>;
  // Actualiza solo si nadie cambió el registro desde que se leyó; devuelve cuántos cambió.
  actualizar(id: string, leidoEn: Date, datos: Partial<DatosSesion> & { estado?: string; motivoCancelacion?: string }, cambios: Cambio[]): Promise<number>;
  contarInscritosActivos(sesionId: string): Promise<number>;
  cancelarAtomica?(id: string, leidoEn: Date, usuarioId: string, motivo: string, cambios: Cambio[]): Promise<number>;
  buscarSolapeCapacitador?(
    capacitadorId: string,
    excluirSesionId: string,
    inicio: Date,
    fin: Date,
  ): Promise<{ id: string; titulo: string; inicio: Date; fin: Date } | null>;
}

export class ErrorSesionCapacitacion extends Error {
  status: number;
  detalles?: Record<string, string>;
  constructor(mensaje: string, status = 400, detalles?: Record<string, string>) {
    super(mensaje);
    this.status = status;
    this.detalles = detalles;
  }
}

const ID_VALIDO = /^[a-f\d]{24}$/i;
const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

// Perú no usa horario de verano: America/Lima es siempre UTC-5.
function enLima(fecha: string, hora: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) return null;
  const dia = new Date(`${fecha}T00:00:00Z`);
  if (Number.isNaN(dia.getTime()) || !dia.toISOString().startsWith(fecha)) return null; // 30 de febrero
  return new Date(`${fecha}T${hora}:00-05:00`);
}

function esHttps(valor: string) {
  try { return new URL(valor).protocol === 'https:'; } catch { return false; }
}

export function validarSesion(cuerpo: unknown, ahora = new Date()): DatosSesion {
  const c = (cuerpo ?? {}) as Record<string, unknown>;
  const errores: Record<string, string> = {};
  const fecha = texto(c.fecha);
  const inicio = enLima(fecha, texto(c.horaInicio));
  const fin = enLima(fecha, texto(c.horaFin));
  if (!enLima(fecha, '00:00')) errores.fecha = 'Indica una fecha válida.';
  else if (inicio && inicio <= ahora) errores.fecha = 'La sesión debe ser en una fecha futura.';
  if (!enLima('2000-01-01', texto(c.horaInicio))) errores.horaInicio = 'Indica la hora de inicio.';
  if (!enLima('2000-01-01', texto(c.horaFin))) errores.horaFin = 'Indica la hora de fin.';
  else if (inicio && fin && fin <= inicio) errores.horaFin = 'La hora de fin debe ser posterior a la de inicio.';
  const modalidad = c.modalidad as Modalidad;
  const lugar = texto(c.lugar).slice(0, 200);
  const enlace = texto(c.enlace).slice(0, 500);
  if (modalidad !== 'PRESENCIAL' && modalidad !== 'VIRTUAL') errores.modalidad = 'Elige presencial o virtual.';
  if (modalidad === 'PRESENCIAL' && !lugar) errores.lugar = 'Indica el lugar.';
  if (modalidad === 'VIRTUAL' && !esHttps(enlace)) errores.enlace = 'Indica un enlace https válido.';
  const cupo = Number(c.cupo);
  if (!Number.isInteger(cupo) || cupo < 1) errores.cupo = 'El cupo debe ser un entero de 1 o más.';
  if (Object.keys(errores).length) throw new ErrorSesionCapacitacion('Revisa los datos de la sesión.', 400, errores);
  return {
    inicio: inicio!, fin: fin!, modalidad, cupo,
    lugar: modalidad === 'PRESENCIAL' ? lugar : null,
    enlace: modalidad === 'VIRTUAL' ? enlace : null,
  };
}

const CAMPOS = ['inicio', 'fin', 'modalidad', 'lugar', 'enlace', 'cupo'] as const;
const comoTexto = (v: Date | string | number | null) => (v instanceof Date ? v.toISOString() : String(v ?? ''));

export function crearServicioSesiones(repo: RepositorioSesiones) {
  async function programada(id: string) {
    const sesion = ID_VALIDO.test(id) ? await repo.buscar(id) : null;
    if (!sesion) throw new ErrorSesionCapacitacion('Sesión no encontrada.', 404);
    if (sesion.estado !== 'PROGRAMADA') throw new ErrorSesionCapacitacion('La sesión está cancelada.', 409);
    return sesion;
  }
  // Una sesión iniciada o ya realizada es historial: no se reprograma ni se cancela.
  async function porEmpezar(id: string) {
    const sesion = await programada(id);
    if (sesion.inicio <= new Date()) throw new ErrorSesionCapacitacion('La sesión ya empezó; no se puede modificar ni cancelar.', 409);
    return sesion;
  }
  async function guardar(sesion: SesionRegistro, datos: Parameters<RepositorioSesiones['actualizar']>[2], cambios: Cambio[]) {
    if ((await repo.actualizar(sesion.id, sesion.updatedAt, datos, cambios)) !== 1) {
      throw new ErrorSesionCapacitacion('La sesión cambió mientras la editabas. Recarga e inténtalo de nuevo.', 409);
    }
  }

  return {
    listar: () => repo.listar(),
    async crear(cuerpo: unknown) {
      const datos = validarSesion(cuerpo);
      const capacitacionId = texto((cuerpo as Record<string, unknown>)?.capacitacionId);
      const capacitacion = ID_VALIDO.test(capacitacionId) ? await repo.buscarCapacitacion(capacitacionId) : null;
      if (capacitacion?.estado !== 'PUBLICADA' || capacitacion.ambito !== 'INTERNO') {
        throw new ErrorSesionCapacitacion('Revisa los datos de la sesión.', 400, { capacitacionId: 'Elige una capacitación interna publicada.' });
      }
      return repo.crear({ ...datos, capacitacionId, estado: 'PROGRAMADA' });
    },
    async editar(usuarioId: string, id: string, cuerpo: unknown) {
      const sesion = await porEmpezar(id);
      const datos = validarSesion(cuerpo);
      const inscritos = await repo.contarInscritosActivos(id);
      if (datos.cupo < inscritos) {
        throw new ErrorSesionCapacitacion('Revisa los datos de la sesión.', 400, { cupo: `Hay ${inscritos} inscritos activos.` });
      }
      const cambiaHorario =
        sesion.inicio.getTime() !== datos.inicio.getTime() ||
        sesion.fin.getTime() !== datos.fin.getTime();
      if (sesion.capacitadorId && cambiaHorario && repo.buscarSolapeCapacitador) {
        const solape = await repo.buscarSolapeCapacitador(
          sesion.capacitadorId,
          id,
          datos.inicio,
          datos.fin,
        );
        if (solape) {
          throw new ErrorSesionCapacitacion(
            `El capacitador asignado ya tiene otra sesión PROGRAMADA en conflicto ("${solape.titulo}", ${solape.inicio.toISOString()} – ${solape.fin.toISOString()}).`,
            409,
            { horaInicio: 'Se solapa con otra sesión del capacitador asignado.' },
          );
        }
      }
      const fecha = new Date();
      const cambios = CAMPOS.filter(campo => comoTexto(sesion[campo]) !== comoTexto(datos[campo]))
        .map(campo => ({ fecha, usuarioId, campo, anterior: comoTexto(sesion[campo]) }));
      if (cambios.length) await guardar(sesion, datos, cambios);
    },
    async cancelar(usuarioId: string, id: string, cuerpo: unknown) {
      const sesion = await porEmpezar(id);
      const motivo = texto((cuerpo as Record<string, unknown>)?.motivo).slice(0, 500);
      if (!motivo) throw new ErrorSesionCapacitacion('Indica el motivo de la cancelación.', 400, { motivo: 'El motivo es obligatorio.' });
      const cambios = [{ fecha: new Date(), usuarioId, campo: 'estado', anterior: sesion.estado }];
      if (repo.cancelarAtomica) {
        if ((await repo.cancelarAtomica(id, sesion.updatedAt, usuarioId, motivo, cambios)) !== 1) {
          throw new ErrorSesionCapacitacion('La sesión cambió mientras la cancelabas. Recarga e inténtalo de nuevo.', 409);
        }
      } else {
        await guardar(sesion, { estado: 'CANCELADA', motivoCancelacion: motivo }, cambios);
      }
    },
  };
}
