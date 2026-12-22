import { NextRequest, NextResponse } from 'next/server';
import { NOMBRE_COOKIE } from '@/lib/autenticacion';
import { exigirAdministrador } from '@/lib/permisos';
import { obtenerSesion } from '@/lib/sesion';
import { repositorioSesiones } from '@/lib/repositorio-sesiones-capacitacion';
import { ErrorSesionCapacitacion, crearServicioSesiones } from '@/lib/sesiones-capacitacion';

const servicio = () => crearServicioSesiones(repositorioSesiones);

// Permisos, cuerpo y errores → HTTP, comunes a las tres rutas de sesiones.
async function atender(solicitud: NextRequest, accion: (cuerpo: unknown, usuarioId: string) => Promise<NextResponse>) {
  const rechazo = await exigirAdministrador(solicitud);
  if (rechazo) return rechazo;
  try {
    const usuario = await obtenerSesion(solicitud.cookies.get(NOMBRE_COOKIE)?.value);
    const cuerpo = solicitud.method === 'GET' ? null : await solicitud.json().catch(() => null);
    return await accion(cuerpo, usuario!.id);
  } catch (error) {
    if (error instanceof ErrorSesionCapacitacion) {
      return NextResponse.json({ ok: false, error: error.message, detalles: error.detalles }, { status: error.status });
    }
    return NextResponse.json({ ok: false, error: 'No pudimos procesar la sesión. Inténtalo nuevamente.' }, { status: 503 });
  }
}

export const listarSesiones = (solicitud: NextRequest) =>
  atender(solicitud, async () => NextResponse.json({ ok: true, sesiones: await servicio().listar() }));

export const crearSesion = (solicitud: NextRequest) =>
  atender(solicitud, async cuerpo => NextResponse.json({ ok: true, sesion: await servicio().crear(cuerpo) }, { status: 201 }));

export const editarSesion = (solicitud: NextRequest, id: string) =>
  atender(solicitud, async (cuerpo, usuarioId) => { await servicio().editar(usuarioId, id, cuerpo); return NextResponse.json({ ok: true }); });

export const cancelarSesion = (solicitud: NextRequest, id: string) =>
  atender(solicitud, async (cuerpo, usuarioId) => { await servicio().cancelar(usuarioId, id, cuerpo); return NextResponse.json({ ok: true }); });
