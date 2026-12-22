import { NextRequest, NextResponse } from 'next/server';
import { AVISO, aceptarAviso } from '@/lib/aviso-privacidad';
import { NOMBRE_COOKIE, destinoPorRol } from '@/lib/autenticacion';
import { esSolicitudMismoOrigen } from '@/lib/origen';
import { obtenerSesion } from '@/lib/sesion';

// Acepta el aviso vigente. No pasa por permisos.ts: ese control exige justamente haberlo aceptado.
export async function POST(solicitud: NextRequest) {
  if (!esSolicitudMismoOrigen(solicitud)) return NextResponse.json({ error: 'Solicitud no permitida' }, { status: 403 });
  try {
    const usuario = await obtenerSesion(solicitud.cookies.get(NOMBRE_COOKIE)?.value);
    if (!usuario) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 });
    const cuerpo = await solicitud.json().catch(() => null);
    if (cuerpo?.version !== AVISO.version) return NextResponse.json({ error: 'El aviso cambió. Recarga la página.' }, { status: 409 });
    await aceptarAviso(usuario.id);
    return NextResponse.json({ destino: destinoPorRol(usuario.role) });
  } catch { return NextResponse.json({ error: 'No pudimos registrar tu aceptación. Inténtalo nuevamente.' }, { status: 503 }); }
}
