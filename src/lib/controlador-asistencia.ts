import { NextRequest, NextResponse } from 'next/server';
import type { UsuarioSesion } from '@/lib/autenticacion';
import { exigirCapacitador, exigirSesionInterna } from '@/lib/permisos';
import { crearServicioAsistencia, ErrorAsistencia } from '@/lib/asistencia';
import { crearRepositorioAsistenciaPrisma } from '@/lib/repositorio-asistencia';

export interface GuardiasAsistencia {
  exigirSesion(
    solicitud: NextRequest,
  ): Promise<{ usuario: UsuarioSesion } | { respuesta: Response }>;
  exigirCapacitador(
    solicitud: NextRequest,
  ): Promise<{ usuario: UsuarioSesion } | { respuesta: Response }>;
  exigirAdmin(
    solicitud: NextRequest,
  ): Promise<{ usuario: UsuarioSesion } | { respuesta: Response }>;
}

const guardiasPorDefecto: GuardiasAsistencia = {
  exigirSesion: solicitud => exigirSesionInterna(solicitud),
  exigirCapacitador: solicitud => exigirCapacitador(solicitud),
  async exigirAdmin(solicitud) {
    const res = await exigirSesionInterna(solicitud);
    if ('respuesta' in res) return res;
    if (res.usuario.role !== 'ADMINISTRADOR') {
      return {
        respuesta: NextResponse.json(
          { ok: false, error: 'No tienes permiso para esta acción' },
          { status: 403 },
        ),
      };
    }
    return res;
  },
};

function crearServicioPorDefecto() {
  return crearServicioAsistencia(crearRepositorioAsistenciaPrisma());
}

function responderError(error: unknown, mensajeGenerico: string) {
  if (error instanceof ErrorAsistencia) {
    return NextResponse.json(
      { ok: false, codigo: error.codigo, error: error.message },
      { status: error.status },
    );
  }
  return NextResponse.json({ ok: false, error: mensajeGenerico }, { status: 503 });
}

export async function manejarGetAsistenciaSesion(
  solicitud: NextRequest,
  sesionId: string,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirSesion(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  try {
    const datos = await servicio.consultarNominaSesion(sesion.usuario, sesionId);
    return NextResponse.json(
      { ok: true, ...datos },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return responderError(error, 'No pudimos consultar la asistencia de la sesión.');
  }
}

export async function manejarPutAsistenciaSesion(
  solicitud: NextRequest,
  sesionId: string,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirCapacitador(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  const cuerpo = await solicitud.json().catch(() => null);
  const inscripcionId = typeof cuerpo?.inscripcionId === 'string' ? cuerpo.inscripcionId.trim() : '';

  try {
    const datos = await servicio.marcarAsistencia(
      sesion.usuario.id,
      sesionId,
      inscripcionId,
      cuerpo?.estado,
    );
    return NextResponse.json(
      { ok: true, datos, mensaje: 'Asistencia registrada correctamente.' },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return responderError(error, 'No pudimos registrar la asistencia.');
  }
}

export async function manejarGetMiAsistencia(
  solicitud: NextRequest,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirSesion(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  // CA-04: el colaborador solo puede ver su propia asistencia
  const idExterno =
    solicitud.nextUrl.searchParams.get('usuarioId') ??
    solicitud.nextUrl.searchParams.get('colaboradorId');
  if (idExterno && idExterno !== sesion.usuario.id) {
    return NextResponse.json(
      { ok: false, error: 'No tienes permiso para consultar la asistencia de otra persona.' },
      { status: 403 },
    );
  }

  try {
    const datos = await servicio.consultarMiAsistencia(sesion.usuario.id);
    return NextResponse.json({ ok: true, datos }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return responderError(error, 'No pudimos consultar tu asistencia.');
  }
}

export async function manejarGetResumenAdminAsistencia(
  solicitud: NextRequest,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirAdmin(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  try {
    const datos = await servicio.listarResumenesAdmin();
    return NextResponse.json({ ok: true, datos }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return responderError(error, 'No pudimos obtener el resumen de asistencia.');
  }
}
