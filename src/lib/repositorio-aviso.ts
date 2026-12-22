import { prisma } from '@/lib/prisma';

export async function existeAceptacion(usuarioId: string, version: string) {
  return (await prisma.aceptacionAviso.findUnique({ where: { usuarioId_version: { usuarioId, version } } })) !== null;
}

export async function crearAceptacion(usuarioId: string, version: string) {
  try {
    await prisma.aceptacionAviso.create({ data: { usuarioId, version } });
  } catch (error) {
    if ((error as { code?: string })?.code !== 'P2002') throw error; // ya estaba aceptada
  }
}
