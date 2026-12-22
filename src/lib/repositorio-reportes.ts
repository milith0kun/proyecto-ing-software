import { prisma } from '@/lib/prisma';
import type { FiltrosReporte } from '@/lib/reportes';

export function listarDatosReporte(filtros: FiltrosReporte) {
  const where: Record<string, unknown> = {};
  if (filtros.puestoId) {
    where.puesto = { is: { id: filtros.puestoId } };
  } else if (filtros.areaId) {
    where.puesto = { is: { area: { is: { id: filtros.areaId } } } };
  }

  return prisma.colaborador.findMany({
    where,
    include: {
      puesto: { include: { area: true } },
      rutaOnboarding: { include: { pasos: { include: { capacitacion: true }, orderBy: { orden: 'asc' } } } },
      user: {
        include: {
          progresos: true,
          intentosEvaluacion: {
            include: { evaluacion: { include: { capacitacion: true } } },
            orderBy: { enviadoEn: 'desc' },
          },
        },
      },
    },
    orderBy: { nombre: 'asc' },
  });
}

export function listarOpcionesReporte() {
  return Promise.all([
    prisma.area.findMany({ where: { activa: true }, select: { id: true, nombre: true }, orderBy: { nombre: 'asc' } }),
    prisma.puestoTrabajo.findMany({ select: { id: true, nombre: true, areaId: true }, orderBy: { nombre: 'asc' } }),
  ]).then(([areas, puestos]) => ({ areas, puestos }));
}
