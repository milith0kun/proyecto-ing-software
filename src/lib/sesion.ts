import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { aceptoAvisoVigente } from '@/lib/aviso-privacidad';
import { prisma } from '@/lib/prisma';
import { NOMBRE_COOKIE, obtenerSecretoAuth, resolverSesion, type UsuarioSesion } from './autenticacion.ts';

export async function obtenerSesion(token?: string): Promise<UsuarioSesion | null> {
  return resolverSesion(token, obtenerSecretoAuth(),
    id => prisma.sesion.findUnique({ where: { id }, include: { usuario: true } }));
}

export async function sesionActual() {
  return obtenerSesion((await cookies()).get(NOMBRE_COOKIE)?.value);
}

// Páginas privadas (HU-023): sin sesión va al login; sin el aviso vigente aceptado, al aviso.
export async function usuarioConAviso(): Promise<UsuarioSesion> {
  const usuario = await sesionActual().catch(() => null);
  if (!usuario) redirect('/login');
  if (!(await aceptoAvisoVigente(usuario.id))) redirect('/aviso-privacidad');
  return usuario;
}
