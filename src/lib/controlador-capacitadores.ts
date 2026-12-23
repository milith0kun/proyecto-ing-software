// Controlador HTTP para gestión de capacitadores y «Mis sesiones» (HU-018 / CGB-91).

import { NextRequest, NextResponse } from 'next/server';
import { NOMBRE_COOKIE } from './autenticacion';
import { ErrorCapacitadores } from './capacitadores';
import { exigirAdministrador, exigirCapacitador } from './permisos';
import { repositorioCapacitadoresPrisma } from './repositorio-capacitadores';
import {
  cambiarRolCapacitadorCuenta,
  consultarDetalleMiSesionCapacitador,
  consultarMisSesionesCapacitador,
  designarCapacitadorEnSesion,
  listarCuentasParaCapacitador,
  type RepositorioCapacitadores,
} from './servicio-capacitadores';
import { obtenerSesion } from './sesion';

const CABECERAS_NO_STORE = { 'Cache-Control': 'no-store' };

export type RegistradorErrorCapacitadores = (
  evento: string,
  meta?: Record<string, unknown>,
) => void;

export interface DependenciasControladorCapacitadores {
  repositorio?: RepositorioCapacitadores;
  registrarError?: RegistradorErrorCapacitadores;
}

const registrarErrorConsola: RegistradorErrorCapacitadores = (evento, meta) => {
  console.error(evento, meta ?? {});
};

function responderErrorCapacitadores(
  error: unknown,
  registrarError: RegistradorErrorCapacitadores = registrarErrorConsola,
) {
  if (error instanceof ErrorCapacitadores) {
    return NextResponse.json(
      {
        ok: false,
        error: error.message,
        ...(error.sesionConflicto ? { sesionConflicto: error.sesionConflicto } : {}),
      },
      { status: error.status, headers: CABECERAS_NO_STORE },
    );
  }
  registrarError('[capacitadores] Error inesperado en controlador HTTP (503)', {
    tipo: error instanceof Error ? error.name : 'ErrorDesconocido',
  });
  return NextResponse.json(
    { ok: false, error: 'No pudimos completar la operación de capacitadores. Inténtalo nuevamente.' },
    { status: 503, headers: CABECERAS_NO_STORE },
  );
}

export async function manejarListarCapacitadoresHttp(
  solicitud: NextRequest,
  deps: DependenciasControladorCapacitadores = {},
) {
  const rechazo = await exigirAdministrador(solicitud);
  if (rechazo) return rechazo;

  try {
    const repo = deps.repositorio ?? repositorioCapacitadoresPrisma;
    const resultado = await listarCuentasParaCapacitador(repo);
    return NextResponse.json(
      { ok: true, ...resultado },
      { status: 200, headers: CABECERAS_NO_STORE },
    );
  } catch (error) {
    return responderErrorCapacitadores(error, deps.registrarError);
  }
}

export async function manejarAsignarRolCapacitadorHttp(
  solicitud: NextRequest,
  usuarioId: string,
  deps: DependenciasControladorCapacitadores = {},
) {
  const rechazo = await exigirAdministrador(solicitud);
  if (rechazo) return rechazo;

  let cuerpo: Record<string, unknown>;
  try {
    cuerpo = (await solicitud.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'El cuerpo JSON de la solicitud es inválido.' },
      { status: 400, headers: CABECERAS_NO_STORE },
    );
  }

  try {
    const repo = deps.repositorio ?? repositorioCapacitadoresPrisma;
    const cuenta = await cambiarRolCapacitadorCuenta(usuarioId, cuerpo?.rol, repo);
    return NextResponse.json(
      { ok: true, cuenta },
      { status: 200, headers: CABECERAS_NO_STORE },
    );
  } catch (error) {
    return responderErrorCapacitadores(error, deps.registrarError);
  }
}

export async function manejarDesignarSesionHttp(
  solicitud: NextRequest,
  sesionId: string,
  deps: DependenciasControladorCapacitadores = {},
) {
  const rechazo = await exigirAdministrador(solicitud);
  if (rechazo) return rechazo;

  let cuerpo: Record<string, unknown>;
  try {
    cuerpo = (await solicitud.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'El cuerpo JSON de la solicitud es inválido.' },
      { status: 400, headers: CABECERAS_NO_STORE },
    );
  }

  try {
    const repo = deps.repositorio ?? repositorioCapacitadoresPrisma;
    const usuario = await obtenerSesion(solicitud.cookies.get(NOMBRE_COOKIE)?.value).catch(() => null);
    const sesion = await designarCapacitadorEnSesion(
      sesionId,
      cuerpo?.capacitadorId,
      repo,
      usuario?.id ?? 'sistema',
    );
    return NextResponse.json(
      {
        ok: true,
        sesion: {
          id: sesion.id,
          capacitacionId: sesion.capacitacionId,
          capacitacionTitulo: sesion.capacitacionTitulo,
          estado: sesion.estado,
          inicio: sesion.inicio.toISOString(),
          fin: sesion.fin.toISOString(),
          capacitadorId: sesion.capacitadorId,
          capacitadorNombre: sesion.capacitadorNombre ?? null,
        },
      },
      { status: 200, headers: CABECERAS_NO_STORE },
    );
  } catch (error) {
    return responderErrorCapacitadores(error, deps.registrarError);
  }
}

export async function manejarMisSesionesHttp(
  solicitud: NextRequest,
  deps: DependenciasControladorCapacitadores = {},
) {
  const sesion = await exigirCapacitador(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  try {
    const repo = deps.repositorio ?? repositorioCapacitadoresPrisma;
    const sesiones = await consultarMisSesionesCapacitador(sesion.usuario.id, repo);
    return NextResponse.json(
      { ok: true, sesiones },
      { status: 200, headers: CABECERAS_NO_STORE },
    );
  } catch (error) {
    return responderErrorCapacitadores(error, deps.registrarError);
  }
}

export async function manejarDetalleMiSesionHttp(
  solicitud: NextRequest,
  sesionId: string,
  deps: DependenciasControladorCapacitadores = {},
) {
  const sesion = await exigirCapacitador(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  try {
    const repo = deps.repositorio ?? repositorioCapacitadoresPrisma;
    const detalle = await consultarDetalleMiSesionCapacitador(
      sesionId,
      sesion.usuario.id,
      repo,
    );
    return NextResponse.json(
      { ok: true, sesion: detalle },
      { status: 200, headers: CABECERAS_NO_STORE },
    );
  } catch (error) {
    return responderErrorCapacitadores(error, deps.registrarError);
  }
}
