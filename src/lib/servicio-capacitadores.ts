// Capa de lógica de negocio para capacitadores y sus sesiones (HU-018 / CGB-91).
// Sin dependencias de protocolo web ni de Prisma (ARQ-05).

import {
  autorizarDetalleSesionCapacitador,
  type CuentaAsignableCapacitador,
  ErrorCapacitadores,
  filtrarMisSesionesCapacitador,
  type RolAsignableCapacitador,
  type SesionAsignable,
  validarAsignacionCapacitadorASesion,
  validarAsignacionRolCapacitador,
  validarRevocacionRolCapacitador,
  type VistaMiSesionCapacitador,
} from './capacitadores';
import { repositorioCapacitadoresPrisma } from './repositorio-capacitadores';

export interface RepositorioCapacitadores {
  listarCuentasInternas(): Promise<CuentaAsignableCapacitador[]>;
  buscarCuentaPorId(id: string): Promise<CuentaAsignableCapacitador | null>;
  actualizarRolCuenta(
    id: string,
    rol: RolAsignableCapacitador,
  ): Promise<CuentaAsignableCapacitador>;
  buscarSesionPorId(sesionId: string): Promise<SesionAsignable | null>;
  listarSesionesPorCapacitador(capacitadorId: string): Promise<SesionAsignable[]>;
  asignarCapacitadorASesion(
    sesionId: string,
    capacitadorId: string,
    leidoEn?: Date,
    autorId?: string,
    anterior?: string,
  ): Promise<SesionAsignable>;
}

// Serializa mutaciones concurrentes sobre un mismo capacitador en el proceso,
// complementando la transacción atómica de base de datos en el repositorio.
const colasPorCapacitador = new Map<string, Promise<unknown>>();

async function ejecutarEnSeriePorCapacitador<T>(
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

export async function listarCuentasParaCapacitador(
  repositorio: RepositorioCapacitadores = repositorioCapacitadoresPrisma,
): Promise<{
  cuentas: CuentaAsignableCapacitador[];
  capacitadoresActivos: CuentaAsignableCapacitador[];
}> {
  const cuentas = await repositorio.listarCuentasInternas();
  const elegibles = cuentas.filter((c) => c.role !== 'ADMINISTRADOR');
  const capacitadoresActivos = elegibles.filter(
    (c) => c.activo && c.role === 'CAPACITADOR',
  );
  return { cuentas: elegibles, capacitadoresActivos };
}

export async function cambiarRolCapacitadorCuenta(
  usuarioId: string,
  nuevoRol: unknown,
  repositorio: RepositorioCapacitadores = repositorioCapacitadoresPrisma,
  ahora: () => Date = () => new Date(),
): Promise<CuentaAsignableCapacitador> {
  const idLimpio = usuarioId.trim();
  if (!idLimpio) {
    throw new ErrorCapacitadores('El identificador de cuenta es obligatorio.', 400);
  }
  return ejecutarEnSeriePorCapacitador(idLimpio, async () => {
    const cuenta = await repositorio.buscarCuentaPorId(idLimpio);
    const rolValidado = validarAsignacionRolCapacitador(cuenta, nuevoRol);

    if (cuenta!.role === rolValidado) {
      return cuenta!;
    }
    if (cuenta!.role === 'CAPACITADOR' && rolValidado === 'COLABORADOR') {
      const sesionesActuales = await repositorio.listarSesionesPorCapacitador(idLimpio);
      validarRevocacionRolCapacitador(sesionesActuales, ahora());
    }
    return repositorio.actualizarRolCuenta(idLimpio, rolValidado);
  });
}

export async function designarCapacitadorEnSesion(
  sesionId: string,
  capacitadorId: unknown,
  repositorio: RepositorioCapacitadores = repositorioCapacitadoresPrisma,
  autorId = 'sistema',
): Promise<SesionAsignable> {
  const idSesion = sesionId.trim();
  const idCap = typeof capacitadorId === 'string' ? capacitadorId.trim() : '';
  if (!idSesion || !idCap) {
    throw new ErrorCapacitadores('La sesión y el capacitador son obligatorios.', 400);
  }

  return ejecutarEnSeriePorCapacitador(idCap, async () => {
    const [sesion, capacitador, sesionesActuales] = await Promise.all([
      repositorio.buscarSesionPorId(idSesion),
      repositorio.buscarCuentaPorId(idCap),
      repositorio.listarSesionesPorCapacitador(idCap),
    ]);

    validarAsignacionCapacitadorASesion(sesion, capacitador, sesionesActuales);
    if (sesion!.capacitadorId === idCap) {
      return sesion!;
    }
    return repositorio.asignarCapacitadorASesion(
      idSesion,
      idCap,
      sesion?.updatedAt,
      autorId,
      sesion?.capacitadorId ?? '',
    );
  });
}

export async function consultarMisSesionesCapacitador(
  capacitadorId: string,
  repositorio: RepositorioCapacitadores = repositorioCapacitadoresPrisma,
): Promise<VistaMiSesionCapacitador[]> {
  const sesiones = await repositorio.listarSesionesPorCapacitador(capacitadorId);
  return filtrarMisSesionesCapacitador(sesiones, capacitadorId);
}

export async function consultarDetalleMiSesionCapacitador(
  sesionId: string,
  capacitadorId: string,
  repositorio: RepositorioCapacitadores = repositorioCapacitadoresPrisma,
): Promise<VistaMiSesionCapacitador> {
  const idLimpio = sesionId.trim();
  if (!idLimpio) {
    throw new ErrorCapacitadores('El identificador de sesión es obligatorio.', 400);
  }
  const sesion = await repositorio.buscarSesionPorId(idLimpio);
  return autorizarDetalleSesionCapacitador(sesion, capacitadorId);
}
