// Capa de acceso a datos de autenticación y control de intentos (HU-025 / CGB-126).
// Único módulo del flujo de acceso que conoce Prisma.
import { prisma } from '@/lib/prisma';
import type { CuentaInterna } from '@/lib/autenticacion';
import type { EstadoIntentosAcceso } from '@/lib/proteccion-acceso';

export interface RegistroIntentoAcceso extends EstadoIntentosAcceso {
  clave: string;
}

export interface DatosCrearIntentoAcceso {
  clave: string;
  fallos: number;
  ventanaDesde: Date;
  bloqueadoHasta: Date | null;
}

export interface DatosActualizarIntentoAcceso {
  fallos: number;
  ventanaDesde: Date;
  bloqueadoHasta: Date | null;
}

export interface RepositorioAcceso {
  buscarCuentaPorCorreo(correo: string): Promise<CuentaInterna | null>;
  crearSesion(datos: { id: string; usuarioId: string; expiraEn: Date }): Promise<unknown>;
  eliminarSesion(id: string, usuarioId: string): Promise<unknown>;
  buscarIntentoAcceso(clave: string): Promise<RegistroIntentoAcceso | null>;
  crearIntentoAcceso(datos: DatosCrearIntentoAcceso): Promise<RegistroIntentoAcceso>;
  actualizarIntentoAccesoSiNoCambio(
    clave: string,
    updatedAt: Date | undefined,
    datos: DatosActualizarIntentoAcceso,
    estadoPrevio?: EstadoIntentosAcceso,
  ): Promise<{ count: number }>;
  reiniciarIntentoAcceso(clave: string): Promise<void>;
}

export const repositorioAccesoPrisma: RepositorioAcceso = {
  buscarCuentaPorCorreo(correo) {
    return prisma.user.findUnique({ where: { email: correo } });
  },
  crearSesion(datos) {
    return prisma.sesion.create({ data: datos });
  },
  eliminarSesion(id, usuarioId) {
    return prisma.sesion.deleteMany({ where: { id, usuarioId } });
  },
  buscarIntentoAcceso(clave) {
    return prisma.intentoAcceso.findUnique({ where: { clave } });
  },
  crearIntentoAcceso(datos) {
    return prisma.intentoAcceso.create({ data: datos });
  },
  actualizarIntentoAccesoSiNoCambio(clave, updatedAt, datos, estadoPrevio) {
    if (estadoPrevio) {
      return prisma.intentoAcceso.updateMany({
        where: {
          clave,
          fallos: estadoPrevio.fallos,
          ventanaDesde: estadoPrevio.ventanaDesde,
          bloqueadoHasta: estadoPrevio.bloqueadoHasta,
        },
        data: datos,
      });
    }
    return prisma.intentoAcceso.updateMany({ where: { clave, updatedAt }, data: datos });
  },
  async reiniciarIntentoAcceso(clave) {
    await prisma.intentoAcceso.deleteMany({ where: { clave } });
  },
};
