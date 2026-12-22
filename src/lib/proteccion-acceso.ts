// Reglas puras de protección contra abuso de credenciales (HU-025 / CGB-126).
// Sin imports de infraestructura ni framework (ARQ-05 / DIS-10).

export const MENSAJE_CREDENCIALES_INVALIDAS = 'Credenciales inválidas';

export interface PoliticaIntentosAcceso {
  maxIntentos: number;
  ventanaMs: number;
}

export const POLITICA_INTENTOS_POR_DEFECTO: PoliticaIntentosAcceso = {
  maxIntentos: 5,
  ventanaMs: 15 * 60 * 1000,
};

export interface EstadoIntentosAcceso {
  fallos: number;
  ventanaDesde: Date;
  bloqueadoHasta: Date | null;
  updatedAt?: Date;
}

export class ErrorDemasiadosIntentos extends Error {
  readonly status = 429;
  readonly retryAfterSeg: number;

  constructor(retryAfterSeg: number) {
    super(MENSAJE_CREDENCIALES_INVALIDAS);
    this.name = 'ErrorDemasiadosIntentos';
    this.retryAfterSeg = Math.max(1, Math.ceil(retryAfterSeg));
  }
}

export function resolverPoliticaIntentos(
  entorno: Record<string, string | undefined> = {},
): PoliticaIntentosAcceso {
  const maxRaw = Number(entorno.AUTH_MAX_INTENTOS);
  const minRaw = Number(entorno.AUTH_VENTANA_MIN);
  const maxIntentos =
    Number.isInteger(maxRaw) && maxRaw >= 1 && maxRaw <= 50
      ? maxRaw
      : POLITICA_INTENTOS_POR_DEFECTO.maxIntentos;
  const ventanaMs =
    Number.isFinite(minRaw) && minRaw >= 1 && minRaw <= 1440
      ? Math.round(minRaw * 60 * 1000)
      : POLITICA_INTENTOS_POR_DEFECTO.ventanaMs;
  return { maxIntentos, ventanaMs };
}

export function normalizarCorreoIntento(correo: unknown): string {
  return typeof correo === 'string' ? correo.trim().toLowerCase().slice(0, 254) : '';
}

export function normalizarIp(valor: string): string {
  let ip = valor.trim().toLowerCase();
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }
  const matchIpv4Puerto = ip.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
  if (matchIpv4Puerto) {
    ip = matchIpv4Puerto[1];
  }
  return ip;
}

export function extraerOrigenCliente(
  cabeceras: { xForwardedFor?: string | null; xRealIp?: string | null },
  confiarProxy: boolean,
  ipDirecta?: string | null,
): string {
  if (!confiarProxy) {
    return ipDirecta && ipDirecta.trim() ? normalizarIp(ipDirecta) : 'directo';
  }
  if (cabeceras.xForwardedFor) {
    const saltos = cabeceras.xForwardedFor
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (saltos.length > 0) {
      return normalizarIp(saltos[saltos.length - 1]);
    }
  }
  if (cabeceras.xRealIp && cabeceras.xRealIp.trim()) {
    return normalizarIp(cabeceras.xRealIp);
  }
  if (ipDirecta && ipDirecta.trim()) {
    return normalizarIp(ipDirecta);
  }
  return 'proxy-sin-ip';
}

export function verificarBloqueoActivo(estado: EstadoIntentosAcceso | null, ahora: Date): void {
  if (!estado?.bloqueadoHasta) return;
  const restanteMs = estado.bloqueadoHasta.getTime() - ahora.getTime();
  if (restanteMs > 0) {
    throw new ErrorDemasiadosIntentos(Math.ceil(restanteMs / 1000));
  }
}

export function calcularSiguienteFallo(
  estadoActual: EstadoIntentosAcceso | null,
  ahora: Date,
  politica: PoliticaIntentosAcceso,
): { fallos: number; ventanaDesde: Date; bloqueadoHasta: Date | null } {
  const ahoraMs = ahora.getTime();
  const bloqueoVencido =
    estadoActual?.bloqueadoHasta !== null &&
    estadoActual?.bloqueadoHasta !== undefined &&
    estadoActual.bloqueadoHasta.getTime() <= ahoraMs;
  const ventanaExpirada =
    !estadoActual ||
    bloqueoVencido ||
    ahoraMs - estadoActual.ventanaDesde.getTime() >= politica.ventanaMs;

  const fallos = ventanaExpirada ? 1 : estadoActual.fallos + 1;
  const ventanaDesde = ventanaExpirada ? ahora : estadoActual.ventanaDesde;
  const bloqueadoHasta =
    fallos >= politica.maxIntentos ? new Date(ahoraMs + politica.ventanaMs) : null;

  return { fallos, ventanaDesde, bloqueadoHasta };
}
