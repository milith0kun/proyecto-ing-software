// Capa de acceso a datos para capacitadores (HU-018 / CGB-91).
// Único módulo del flujo que importa Prisma. Las operaciones sobre SesionCapacitacion
// se enlazan al modelo dueño de HU-016 (CGB-81) en cuanto entre en main (ARQ §5 / DIS-15).

import { prisma } from '@/lib/prisma';
import type {
  CuentaAsignableCapacitador,
  RolAsignableCapacitador,
  SesionAsignable,
} from './capacitadores';
import type { RepositorioCapacitadores } from './servicio-capacitadores';

const REGEX_OBJECT_ID = /^[a-f\d]{24}$/i;

export const repositorioCapacitadoresPrisma: RepositorioCapacitadores = {
  async listarCuentasInternas(): Promise<CuentaAsignableCapacitador[]> {
    return prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        activo: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async buscarCuentaPorId(id: string): Promise<CuentaAsignableCapacitador | null> {
    if (!REGEX_OBJECT_ID.test(id)) return null;
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        activo: true,
      },
    });
  },

  async actualizarRolCuenta(
    id: string,
    rol: RolAsignableCapacitador,
  ): Promise<CuentaAsignableCapacitador> {
    return prisma.user.update({
      where: { id },
      data: { role: rol },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        activo: true,
      },
    });
  },

  // Punto de integración con SesionCapacitacion (dueño: HU-016 / CGB-81).
  async buscarSesionPorId(sesionId: string): Promise<SesionAsignable | null> {
    void sesionId;
    return null;
  },

  async listarSesionesPorCapacitador(capacitadorId: string): Promise<SesionAsignable[]> {
    void capacitadorId;
    return [];
  },

  async asignarCapacitadorASesion(
    sesionId: string,
    capacitadorId: string,
  ): Promise<SesionAsignable> {
    void sesionId;
    void capacitadorId;
    throw new Error('Modelo SesionCapacitacion pendiente de integración desde HU-016 (CGB-81).');
  },
};
