// Dominio puro de capacitadores y asignación a sesiones (HU-018 / CGB-91).
// Sin dependencias de infraestructura ni framework (ARQ-05 / DIS-10).

export type RolAsignableCapacitador = 'CAPACITADOR' | 'COLABORADOR';

export interface CuentaAsignableCapacitador {
  id: string;
  email: string;
  name: string | null;
  role: string;
  activo: boolean;
}

export interface ResumenInscritoSesion {
  nombre: string;
  email: string;
}

export interface SesionAsignable {
  id: string;
  capacitacionId: string;
  capacitacionTitulo: string;
  estado: string;
  inicio: Date;
  fin: Date;
  modalidad?: string | null;
  lugarOEnlace?: string | null;
  capacitadorId: string | null;
  capacitadorNombre?: string | null;
  inscritosActivos?: ReadonlyArray<Record<string, unknown>>;
  updatedAt?: Date;
}

export interface ResumenConflictoSesion {
  id: string;
  capacitacionTitulo: string;
  inicio: string;
  fin: string;
}

export interface VistaMiSesionCapacitador {
  id: string;
  capacitacionId: string;
  capacitacionTitulo: string;
  estado: string;
  inicio: string;
  fin: string;
  modalidad: string | null;
  lugarOEnlace: string | null;
  capacitadorId: string;
  inscritos: ResumenInscritoSesion[];
}

export class ErrorCapacitadores extends Error {
  readonly status: 400 | 403 | 404 | 409;
  readonly sesionConflicto?: ResumenConflictoSesion;

  constructor(
    mensaje: string,
    status: 400 | 403 | 404 | 409,
    sesionConflicto?: ResumenConflictoSesion,
  ) {
    super(mensaje);
    this.name = 'ErrorCapacitadores';
    this.status = status;
    this.sesionConflicto = sesionConflicto;
  }
}

export function esRolAsignableCapacitador(valor: unknown): valor is RolAsignableCapacitador {
  return valor === 'CAPACITADOR' || valor === 'COLABORADOR';
}

export function validarAsignacionRolCapacitador(
  cuenta: CuentaAsignableCapacitador | null,
  nuevoRol: unknown,
): RolAsignableCapacitador {
  if (!esRolAsignableCapacitador(nuevoRol)) {
    throw new ErrorCapacitadores('El rol solicitado debe ser CAPACITADOR o COLABORADOR.', 400);
  }
  if (!cuenta) {
    throw new ErrorCapacitadores('La cuenta indicada no existe.', 404);
  }
  if (!cuenta.activo) {
    throw new ErrorCapacitadores(
      'Solo se puede asignar o revocar el rol Capacitador en una cuenta activa.',
      400,
    );
  }
  if (cuenta.role === 'ADMINISTRADOR') {
    throw new ErrorCapacitadores(
      'No se puede modificar el rol de una cuenta administradora.',
      409,
    );
  }
  return nuevoRol;
}

export function validarRevocacionRolCapacitador(
  sesionesCapacitador: ReadonlyArray<SesionAsignable>,
  ahora: Date = new Date(),
): void {
  const ahoraMs = ahora.getTime();
  const sesionActiva = sesionesCapacitador.find(
    (s) => s.estado === 'PROGRAMADA' && s.fin.getTime() > ahoraMs,
  );
  if (sesionActiva) {
    throw new ErrorCapacitadores(
      `No se puede revocar el rol Capacitador mientras tenga asignada la sesión PROGRAMADA vigente "${sesionActiva.capacitacionTitulo}" (${sesionActiva.inicio.toISOString()} – ${sesionActiva.fin.toISOString()}). Reasigna o cancela primero la sesión.`,
      409,
      {
        id: sesionActiva.id,
        capacitacionTitulo: sesionActiva.capacitacionTitulo,
        inicio: sesionActiva.inicio.toISOString(),
        fin: sesionActiva.fin.toISOString(),
      },
    );
  }
}

// Intervalo semiabierto [inicio, fin): sesiones contiguas (finA === inicioB) NO se solapan.
export function seSolapanHorarios(
  inicioA: Date,
  finA: Date,
  inicioB: Date,
  finB: Date,
): boolean {
  return inicioA.getTime() < finB.getTime() && inicioB.getTime() < finA.getTime();
}

const colasPorCapacitador = new Map<string, Promise<unknown>>();

export async function ejecutarEnSeriePorCapacitador<T>(
  capacitadorId: string,
  operacion: () => Promise<T>,
): Promise<T> {
  const previa = colasPorCapacitador.get(capacitadorId) ?? Promise.resolve();
  const actual = previa.catch(() => undefined).then(operacion);
  const centinela = actual.then(
    () => undefined,
    () => undefined,
  );
  colasPorCapacitador.set(capacitadorId, centinela);
  try {
    return await actual;
  } finally {
    if (colasPorCapacitador.get(capacitadorId) === centinela) {
      colasPorCapacitador.delete(capacitadorId);
    }
  }
}

export function detectarConflictoHorarioCapacitador(
  sesionObjetivo: SesionAsignable,
  sesionesCapacitador: ReadonlyArray<SesionAsignable>,
): SesionAsignable | null {
  for (const existente of sesionesCapacitador) {
    if (existente.id === sesionObjetivo.id) continue;
    if (existente.estado !== 'PROGRAMADA') continue;
    if (
      seSolapanHorarios(
        sesionObjetivo.inicio,
        sesionObjetivo.fin,
        existente.inicio,
        existente.fin,
      )
    ) {
      return existente;
    }
  }
  return null;
}

export function validarAsignacionCapacitadorASesion(
  sesion: SesionAsignable | null,
  capacitador: CuentaAsignableCapacitador | null,
  sesionesCapacitador: ReadonlyArray<SesionAsignable>,
): void {
  if (!sesion) {
    throw new ErrorCapacitadores('La sesión indicada no existe.', 404);
  }
  if (sesion.estado !== 'PROGRAMADA') {
    throw new ErrorCapacitadores(
      'Solo se puede asignar un capacitador a una sesión en estado PROGRAMADA.',
      409,
    );
  }
  if (!capacitador || !capacitador.activo || capacitador.role !== 'CAPACITADOR') {
    throw new ErrorCapacitadores(
      'El responsable debe ser una cuenta activa con rol CAPACITADOR.',
      400,
    );
  }

  const conflicto = detectarConflictoHorarioCapacitador(sesion, sesionesCapacitador);
  if (conflicto) {
    throw new ErrorCapacitadores(
      `El capacitador ya tiene asignada la sesión en conflicto "${conflicto.capacitacionTitulo}" (${conflicto.inicio.toISOString()} – ${conflicto.fin.toISOString()}).`,
      409,
      {
        id: conflicto.id,
        capacitacionTitulo: conflicto.capacitacionTitulo,
        inicio: conflicto.inicio.toISOString(),
        fin: conflicto.fin.toISOString(),
      },
    );
  }
}

// Minimización de datos personales (RNF-007): expone únicamente nombre y correo del inscrito.
export function sanitizarInscritosSesion(
  inscritos: ReadonlyArray<Record<string, unknown>> | undefined,
): ResumenInscritoSesion[] {
  if (!inscritos) return [];
  return inscritos.map((item) => ({
    nombre: typeof item.nombre === 'string' ? item.nombre : '',
    email: typeof item.email === 'string' ? item.email : '',
  }));
}

export function proyectarMiSesionCapacitador(
  sesion: SesionAsignable,
  capacitadorId: string,
): VistaMiSesionCapacitador {
  return {
    id: sesion.id,
    capacitacionId: sesion.capacitacionId,
    capacitacionTitulo: sesion.capacitacionTitulo,
    estado: sesion.estado,
    inicio: sesion.inicio.toISOString(),
    fin: sesion.fin.toISOString(),
    modalidad: sesion.modalidad ?? null,
    lugarOEnlace: sesion.lugarOEnlace ?? null,
    capacitadorId,
    inscritos: sanitizarInscritosSesion(sesion.inscritosActivos),
  };
}

export function filtrarMisSesionesCapacitador(
  sesiones: ReadonlyArray<SesionAsignable>,
  capacitadorId: string,
): VistaMiSesionCapacitador[] {
  return [...sesiones]
    .filter((s) => s.capacitadorId === capacitadorId)
    .sort((a, b) => a.inicio.getTime() - b.inicio.getTime())
    .map((s) => proyectarMiSesionCapacitador(s, capacitadorId));
}

export function autorizarDetalleSesionCapacitador(
  sesion: SesionAsignable | null,
  capacitadorId: string,
): VistaMiSesionCapacitador {
  if (!sesion) {
    throw new ErrorCapacitadores('La sesión solicitada no existe.', 404);
  }
  if (sesion.capacitadorId !== capacitadorId) {
    throw new ErrorCapacitadores(
      'No tienes permiso para consultar una sesión que no te fue asignada.',
      403,
    );
  }
  return proyectarMiSesionCapacitador(sesion, capacitadorId);
}
