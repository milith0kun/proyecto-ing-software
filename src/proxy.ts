import { NextRequest, NextResponse } from 'next/server';
import { NOMBRE_COOKIE, verificarToken, destinoPorRol, obtenerSecretoAuth, puedeAccederRutaAdmin } from './lib/autenticacion.ts';

// Primera barrera. Los layouts y endpoints verifican también la sesión persistida.
export async function proxy(solicitud: NextRequest) {
  let token = null;
  try {
    token = await verificarToken(solicitud.cookies.get(NOMBRE_COOKIE)?.value, obtenerSecretoAuth());
  } catch {
    token = null;
  }
  if (!token) return NextResponse.redirect(new URL('/login', solicitud.url));
  if (solicitud.nextUrl.pathname.startsWith('/admin') && !puedeAccederRutaAdmin(token.rol, solicitud.nextUrl.pathname)) {
    if (token.rol === 'CAPACITADOR') {
      const aceptaJson = solicitud.headers.get('accept')?.includes('application/json');
      if (aceptaJson) {
        return NextResponse.json(
          { ok: false, error: 'No tienes permiso para acceder a administración.' },
          { status: 403, headers: { 'Cache-Control': 'no-store' } },
        );
      }
      return new NextResponse('No tienes permiso para acceder a administración.', {
        status: 403,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    return NextResponse.redirect(new URL(destinoPorRol(token.rol), solicitud.url));
  }
  return NextResponse.next();
}
export const config = { matcher: ['/admin', '/admin/:path*', '/colaborador', '/colaborador/:path*'] };
