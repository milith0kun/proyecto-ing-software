export interface SolicitudDerechosDto {
  id: string;
  usuarioId: string;
  tipo: string;
  detalle: string;
  estado: string;
  motivoResolucion: string | null;
  resueltoPorId: string | null;
  resueltoEn: string | null;
  createdAt: string;
}

export interface SolicitudDerechosAdminDto extends SolicitudDerechosDto {
  solicitanteNombre: string;
  solicitanteEmail: string;
  colaboradorEstado: string | null;
}

export interface MisDatosDto {
  exportadoEn: string;
  cuenta: {
    id: string;
    nombre: string | null;
    email: string;
    rol: string;
    activo: boolean;
    creadoEn: string;
  };
  colaborador: {
    id: string;
    nombre: string;
    email: string;
    estado: string;
    puesto: string | null;
    rutaAsignada: string | null;
    progreso: number;
    desactivadoEn: string | null;
    anonimizadoEn: string | null;
  } | null;
  progresos: Array<{
    id: string;
    capacitacionId: string;
    capacitacionTitulo: string;
    estado: string;
    ultimoSlide: number;
    slidesConfirmados: number[];
    completadaEn: string | null;
  }>;
  intentosMicrotest: Array<{
    id: string;
    evaluacionId: string;
    evaluacionTitulo: string;
    numero: number;
    aciertos: number;
    puntaje: number;
    aprobado: boolean;
    enviadoEn: string;
  }>;
  aceptacionesAviso: Array<{
    id: string;
    version: string;
    aceptadoEn: string;
  }>;
  solicitudesDerechos: SolicitudDerechosDto[];
}

export interface ColaboradorGestionDto {
  id: string;
  userId: string | null;
  nombre: string;
  email: string;
  estado: string;
  progreso: number;
  puestoNombre: string | null;
  rutaNombre: string | null;
  desactivadoEn: string | null;
  motivoBaja: string | null;
  anonimizadoEn: string | null;
  createdAt: string;
}

async function leerJson<T>(respuesta: Response): Promise<T> {
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !cuerpo?.ok) {
    throw new Error(cuerpo?.error || 'No pudimos completar la operación.');
  }
  return cuerpo as T;
}

export async function obtenerMisDatosCliente(): Promise<MisDatosDto> {
  const res = await fetch('/api/colaborador/mis-datos', { cache: 'no-store' });
  const cuerpo = await leerJson<{ ok: true; datos: MisDatosDto }>(res);
  return cuerpo.datos;
}

export async function crearSolicitudCliente(datos: {
  tipo: 'RECTIFICACION' | 'CANCELACION' | 'OPOSICION';
  detalle: string;
}): Promise<SolicitudDerechosDto> {
  const res = await fetch('/api/colaborador/solicitudes-datos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });
  const cuerpo = await leerJson<{ ok: true; datos: SolicitudDerechosDto }>(res);
  return cuerpo.datos;
}

export async function obtenerPanelAdminDerechosCliente(estado?: string): Promise<{
  solicitudes: SolicitudDerechosAdminDto[];
  colaboradores: ColaboradorGestionDto[];
  plazoConservacionDias: number;
}> {
  const qs = estado && estado !== 'TODAS' ? `?estado=${encodeURIComponent(estado)}` : '';
  const res = await fetch(`/api/admin/solicitudes-datos${qs}`, { cache: 'no-store' });
  return leerJson<{
    ok: true;
    solicitudes: SolicitudDerechosAdminDto[];
    colaboradores: ColaboradorGestionDto[];
    plazoConservacionDias: number;
  }>(res);
}

export async function resolverSolicitudCliente(
  solicitudId: string,
  datos: { estado: 'ATENDIDA' | 'RECHAZADA'; motivoResolucion: string },
): Promise<SolicitudDerechosDto> {
  const res = await fetch(`/api/admin/solicitudes-datos/${encodeURIComponent(solicitudId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });
  const cuerpo = await leerJson<{ ok: true; datos: SolicitudDerechosDto }>(res);
  return cuerpo.datos;
}

export async function darDeBajaColaboradorCliente(
  colaboradorId: string,
  motivo: string,
): Promise<ColaboradorGestionDto> {
  const res = await fetch(`/api/admin/colaboradores/${encodeURIComponent(colaboradorId)}/baja`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ motivo }),
  });
  const cuerpo = await leerJson<{ ok: true; datos: ColaboradorGestionDto }>(res);
  return cuerpo.datos;
}

export async function anonimizarColaboradorCliente(
  colaboradorId: string,
): Promise<ColaboradorGestionDto> {
  const res = await fetch(
    `/api/admin/colaboradores/${encodeURIComponent(colaboradorId)}/anonimizar`,
    { method: 'POST' },
  );
  const cuerpo = await leerJson<{ ok: true; datos: ColaboradorGestionDto }>(res);
  return cuerpo.datos;
}
