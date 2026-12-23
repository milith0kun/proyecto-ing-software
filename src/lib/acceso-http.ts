// Adaptador HTTP para autenticación interna (HU-025 / CGB-126).
import { NextRequest, NextResponse } from 'next/server';
import {
  ErrorConfiguracionAuth,
  NOMBRE_COOKIE,
  opcionesCookie,
  usarCookieSegura,
} from '@/lib/autenticacion';
import { esSolicitudMismoOrigen } from '@/lib/origen';
import {
  ErrorDemasiadosIntentos,
  extraerOrigenCliente,
  MENSAJE_CREDENCIALES_INVALIDAS,
} from '@/lib/proteccion-acceso';
import {
  cerrarSesionInterna,
  ErrorCredencialesInvalidas,
  iniciarSesionInterna,
  type DependenciasServicioAcceso,
} from '@/lib/servicio-acceso';

const SIN_CACHE = { 'Cache-Control': 'no-store' };

export type RegistradorEventoAcceso = (
  nivel: 'warn' | 'error',
  evento: string,
  meta?: Record<string, unknown>,
) => void;

export interface DependenciasAccesoHttp extends DependenciasServicioAcceso {
  ipDirecta?: string | null;
  registrarEvento?: RegistradorEventoAcceso;
}

const registrarPorConsola: RegistradorEventoAcceso = (nivel, evento, meta) => {
  if (nivel === 'warn') {
    console.warn(evento, meta ?? {});
    return;
  }
  console.error(evento, meta ?? {});
};

function esHttpsSolicitud(
  solicitud: NextRequest,
  entorno: Record<string, string | undefined>,
): boolean {
  return (
    solicitud.headers.get('x-forwarded-proto') === 'https' ||
    solicitud.nextUrl.protocol === 'https:' ||
    usarCookieSegura(entorno.APP_URL, entorno.NODE_ENV)
  );
}

export async function manejarLoginHttp(
  solicitud: NextRequest,
  dependencias: DependenciasAccesoHttp = {},
): Promise<NextResponse> {
  if (!esSolicitudMismoOrigen(solicitud)) {
    return NextResponse.json(
      { error: 'Solicitud no permitida' },
      { status: 403, headers: SIN_CACHE },
    );
  }

  let datos: unknown;
  try {
    datos = await solicitud.json();
  } catch {
    return NextResponse.json(
      { error: MENSAJE_CREDENCIALES_INVALIDAS },
      { status: 400, headers: SIN_CACHE },
    );
  }

  const entorno = dependencias.entorno ?? process.env;
  const registrar = dependencias.registrarEvento ?? registrarPorConsola;
  const confiarProxy =
    entorno.TRUST_PROXY === 'true' || entorno.TRUST_PROXY === '1';
  const ipSocket =
    dependencias.ipDirecta ??
    ((solicitud as unknown as { ip?: string | null }).ip ?? null);
  const origenCliente = extraerOrigenCliente(
    {
      xForwardedFor: solicitud.headers.get('x-forwarded-for'),
      xRealIp: solicitud.headers.get('x-real-ip'),
    },
    confiarProxy,
    ipSocket,
  );
  if (entorno.NODE_ENV === 'production' && !origenCliente && entorno.AUTH_SECRET?.trim()) {
    registrar(
      'warn',
      '[auth] Produccion sin IP verificada: configura TRUST_PROXY=true tras el proxy inverso para cumplir CA-03; limitando por correo',
      { confiarProxy },
    );
  }

  try {
    const { token, destino } = await iniciarSesionInterna(
      { datos, origenCliente },
      dependencias,
    );
    const respuesta = NextResponse.json({ destino }, { headers: SIN_CACHE });
    respuesta.cookies.set(
      NOMBRE_COOKIE,
      token,
      opcionesCookie(esHttpsSolicitud(solicitud, entorno)),
    );
    return respuesta;
  } catch (error) {
    if (error instanceof ErrorDemasiadosIntentos) {
      registrar('warn', '[auth] Intento de acceso bloqueado por limite de ventana (429)', {
        retryAfterSeg: error.retryAfterSeg,
      });
      return NextResponse.json(
        { error: MENSAJE_CREDENCIALES_INVALIDAS },
        {
          status: 429,
          headers: {
            ...SIN_CACHE,
            'Retry-After': String(error.retryAfterSeg),
          },
        },
      );
    }
    if (error instanceof ErrorCredencialesInvalidas) {
      return NextResponse.json(
        { error: MENSAJE_CREDENCIALES_INVALIDAS },
        { status: 401, headers: SIN_CACHE },
      );
    }
    if (error instanceof ErrorConfiguracionAuth) {
      registrar('error', '[auth] Configuracion AUTH_SECRET ausente o invalida (503)', {
        tipo: error.name,
      });
      return NextResponse.json(
        { error: 'No pudimos iniciar sesión. Inténtalo más tarde.' },
        { status: 503, headers: SIN_CACHE },
      );
    }
    registrar('error', '[auth] Error inesperado al iniciar sesion interna (503)', {
      tipo: error instanceof Error ? error.name : 'ErrorDesconocido',
    });
    return NextResponse.json(
      { error: 'No pudimos iniciar sesión. Inténtalo más tarde.' },
      { status: 503, headers: SIN_CACHE },
    );
  }
}

export async function manejarLogoutHttp(
  solicitud: NextRequest,
  dependencias: DependenciasAccesoHttp = {},
): Promise<NextResponse> {
  if (!esSolicitudMismoOrigen(solicitud)) {
    return NextResponse.json(
      { error: 'Solicitud no permitida' },
      { status: 403, headers: SIN_CACHE },
    );
  }

  const entorno = dependencias.entorno ?? process.env;
  const registrar = dependencias.registrarEvento ?? registrarPorConsola;
  try {
    await cerrarSesionInterna(
      solicitud.cookies.get(NOMBRE_COOKIE)?.value,
      dependencias,
    );
    const respuesta = NextResponse.json({ destino: '/' }, { headers: SIN_CACHE });
    respuesta.cookies.set(
      NOMBRE_COOKIE,
      '',
      opcionesCookie(esHttpsSolicitud(solicitud, entorno), true),
    );
    return respuesta;
  } catch (error) {
    registrar('error', '[auth] Error al cerrar sesion interna (503)', {
      tipo: error instanceof Error ? error.name : 'ErrorDesconocido',
    });
    return NextResponse.json(
      { error: 'No pudimos cerrar la sesión. Inténtalo nuevamente.' },
      { status: 503, headers: SIN_CACHE },
    );
  }
}
