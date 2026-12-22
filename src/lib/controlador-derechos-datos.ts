import { NextRequest, NextResponse } from 'next/server';
import type { UsuarioSesion } from '@/lib/autenticacion';
import { exigirSesionInterna } from '@/lib/permisos';
import {
  crearServicioDerechosDatos,
  ErrorDerechosDatos,
  obtenerPlazoConservacionDias,
} from '@/lib/derechos-datos';
import { crearRepositorioDerechosDatosPrisma } from '@/lib/repositorio-derechos-datos';

export interface GuardiasDerechosDatos {
  exigirSesion(
    solicitud: NextRequest,
  ): Promise<{ usuario: UsuarioSesion } | { respuesta: Response }>;
  exigirAdmin(
    solicitud: NextRequest,
  ): Promise<{ usuario: UsuarioSesion } | { respuesta: Response }>;
}

const guardiasPorDefecto: GuardiasDerechosDatos = {
  exigirSesion: solicitud => exigirSesionInterna(solicitud),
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
  return crearServicioDerechosDatos(crearRepositorioDerechosDatosPrisma());
}

function responderError(error: unknown, mensajeGenerico: string) {
  if (error instanceof ErrorDerechosDatos) {
    return NextResponse.json(
      { ok: false, codigo: error.codigo, error: error.message },
      { status: error.status },
    );
  }
  return NextResponse.json({ ok: false, error: mensajeGenerico }, { status: 503 });
}

export async function manejarGetMisDatos(
  solicitud: NextRequest,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirSesion(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  // CA-01 y CA-02: el endpoint no acepta un identificador externo, solo la sesión.
  const idExterno =
    solicitud.nextUrl.searchParams.get('usuarioId') ?? solicitud.nextUrl.searchParams.get('id');
  if (idExterno && idExterno !== sesion.usuario.id) {
    return NextResponse.json(
      { ok: false, error: 'No tienes permiso para consultar datos de otra cuenta.' },
      { status: 403 },
    );
  }

  try {
    const datos = await servicio.obtenerMisDatos(sesion.usuario.id);
    const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
    if (solicitud.nextUrl.searchParams.get('descargar') === '1') {
      headers['Content-Disposition'] = 'attachment; filename="mis-datos-cgb.json"';
    }
    return NextResponse.json({ ok: true, datos }, { headers });
  } catch (error) {
    return responderError(error, 'No pudimos obtener tus datos personales.');
  }
}

export async function manejarGetSolicitudesPropias(
  solicitud: NextRequest,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirSesion(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  try {
    const datos = await servicio.listarMisSolicitudes(sesion.usuario.id);
    return NextResponse.json({ ok: true, datos }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return responderError(error, 'No pudimos listar tus solicitudes.');
  }
}

export async function manejarPostSolicitudPropia(
  solicitud: NextRequest,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirSesion(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  const cuerpo = await solicitud.json().catch(() => null);
  try {
    const datos = await servicio.crearSolicitud(sesion.usuario.id, {
      tipo: cuerpo?.tipo,
      detalle: cuerpo?.detalle,
    });
    return NextResponse.json(
      { ok: true, datos, mensaje: 'Solicitud registrada en estado PENDIENTE.' },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return responderError(error, 'No pudimos registrar tu solicitud.');
  }
}

export async function manejarGetSolicitudPropia(
  solicitud: NextRequest,
  solicitudId: string,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirSesion(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  try {
    const datos = await servicio.obtenerSolicitudPropia(sesion.usuario.id, solicitudId);
    return NextResponse.json({ ok: true, datos }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return responderError(error, 'No pudimos consultar la solicitud.');
  }
}

export async function manejarGetPanelAdminDerechos(
  solicitud: NextRequest,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirAdmin(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  try {
    const estado = solicitud.nextUrl.searchParams.get('estado') ?? undefined;
    const datos = await servicio.listarPanelAdmin(estado);
    return NextResponse.json(
      {
        ok: true,
        ...datos,
        plazoConservacionDias: obtenerPlazoConservacionDias(),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return responderError(error, 'No pudimos cargar la gestión de derechos y bajas.');
  }
}

export async function manejarPatchResolverSolicitud(
  solicitud: NextRequest,
  solicitudId: string,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirAdmin(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  const cuerpo = await solicitud.json().catch(() => null);
  try {
    const datos = await servicio.resolverSolicitud(sesion.usuario.id, solicitudId, {
      estado: cuerpo?.estado,
      motivoResolucion: cuerpo?.motivoResolucion,
    });
    return NextResponse.json(
      { ok: true, datos, mensaje: 'Solicitud resuelta correctamente.' },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return responderError(error, 'No pudimos resolver la solicitud.');
  }
}

export async function manejarPostBajaColaborador(
  solicitud: NextRequest,
  colaboradorId: string,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirAdmin(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  const cuerpo = await solicitud.json().catch(() => null);
  try {
    const datos = await servicio.darDeBajaColaborador(colaboradorId, cuerpo?.motivo);
    return NextResponse.json(
      { ok: true, datos, mensaje: 'Colaborador dado de baja y sesiones activas revocadas.' },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return responderError(error, 'No pudimos dar de baja al colaborador.');
  }
}

export async function manejarPostAnonimizarColaborador(
  solicitud: NextRequest,
  colaboradorId: string,
  servicio = crearServicioPorDefecto(),
  guardias = guardiasPorDefecto,
) {
  const sesion = await guardias.exigirAdmin(solicitud);
  if ('respuesta' in sesion) return sesion.respuesta;

  try {
    const datos = await servicio.anonimizarColaborador(colaboradorId);
    return NextResponse.json(
      { ok: true, datos, mensaje: 'Datos del colaborador anonimizados de forma irreversible.' },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return responderError(error, 'No pudimos anonimizar los datos del colaborador.');
  }
}
