// Cliente HTTP de navegador para capacitadores y «Mis sesiones» (HU-018 / CGB-91, ARQ §2).

export interface CuentaCapacitadorCliente {
  id: string;
  email: string;
  name: string | null;
  role: string;
  activo: boolean;
}

export interface InscritoResumenCliente {
  nombre: string;
  email: string;
}

export interface MiSesionCliente {
  id: string;
  capacitacionId: string;
  capacitacionTitulo: string;
  estado: string;
  inicio: string;
  fin: string;
  modalidad: string | null;
  lugarOEnlace: string | null;
  inscritos: InscritoResumenCliente[];
}

export async function consultarCuentasCapacitadores(): Promise<CuentaCapacitadorCliente[]> {
  const respuesta = await fetch('/api/capacitadores', { cache: 'no-store' });
  const datos = await respuesta.json();
  if (!respuesta.ok || !datos.ok) {
    throw new Error(datos.error || 'No se pudo cargar la lista de cuentas.');
  }
  return Array.isArray(datos.cuentas) ? datos.cuentas : [];
}

export async function solicitarCambioRolCapacitador(
  cuentaId: string,
  nuevoRol: 'CAPACITADOR' | 'COLABORADOR',
): Promise<void> {
  const respuesta = await fetch(`/api/capacitadores/${cuentaId}/rol`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rol: nuevoRol }),
  });
  const datos = await respuesta.json();
  if (!respuesta.ok || !datos.ok) {
    throw new Error(datos.error || 'No se pudo actualizar el rol.');
  }
}

export async function consultarMisSesionesAsignadas(): Promise<MiSesionCliente[]> {
  const respuesta = await fetch('/api/colaborador/mis-sesiones', { cache: 'no-store' });
  const datos = await respuesta.json();
  if (!respuesta.ok || !datos.ok) {
    throw new Error(datos.error || 'No pudimos cargar tus sesiones asignadas.');
  }
  return Array.isArray(datos.sesiones) ? datos.sesiones : [];
}
