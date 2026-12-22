// Capa de acceso a datos para capacitadores (HU-018 / CGB-91).
// Gestiona cuentas en `users` y delega el acceso a `sesiones_capacitacion` a su módulo dueño (ARQ §5).

import { prisma } from '@/lib/prisma';
import {
  buscarSesionParaCapacitador,
  guardarCapacitadorDeSesion,
  listarSesionesAsignadasACapacitador,
} from '@/lib/repositorio-sesiones-capacitacion';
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

  async buscarSesionPorId(sesionId: string): Promise<SesionAsignable | null> {
    return buscarSesionParaCapacitador(sesionId);
  },

  async listarSesionesPorCapacitador(capacitadorId: string): Promise<SesionAsignable[]> {
    return listarSesionesAsignadasACapacitador(capacitadorId);
  },

  async asignarCapacitadorASesion(
    sesionId: string,
    capacitadorId: string,
    leidoEn?: Date,
    autorId?: string,
    anterior?: string,
  ): Promise<SesionAsignable> {
    return guardarCapacitadorDeSesion(sesionId, capacitadorId, leidoEn, autorId, anterior);
  },
};
