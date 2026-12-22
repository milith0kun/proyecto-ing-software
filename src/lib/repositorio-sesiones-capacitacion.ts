import { prisma } from '@/lib/prisma';
import type { RepositorioSesiones, SesionRegistro } from '@/lib/sesiones-capacitacion';

export const repositorioSesiones: RepositorioSesiones = {
  buscarCapacitacion: id => prisma.capacitacion.findUnique({ where: { id }, select: { estado: true, ambito: true } }),
  buscar: async id => (await prisma.sesionCapacitacion.findUnique({ where: { id } })) as SesionRegistro | null,
  listar: () => prisma.sesionCapacitacion.findMany({ orderBy: { inicio: 'asc' }, include: { capacitacion: { select: { titulo: true } } } }),
  crear: datos => prisma.sesionCapacitacion.create({ data: datos }),
  actualizar: async (id, leidoEn, datos, cambios) =>
    (await prisma.sesionCapacitacion.updateMany({ where: { id, updatedAt: leidoEn }, data: { ...datos, historial: { push: cambios } } })).count,
  // shortcut: aún no existen inscripciones; HU-017 debe contar aquí las activas.
  contarInscritosActivos: async () => 0,
};

export function listarCapacitacionesProgramables() {
  return prisma.capacitacion.findMany({ where: { estado: 'PUBLICADA', ambito: 'INTERNO' }, select: { id: true, titulo: true }, orderBy: { titulo: 'asc' } });
}
