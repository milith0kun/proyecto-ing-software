// Construcción pura de cabeceras HTTP de seguridad (HU-025 / CGB-126).
// Sin imports de infraestructura ni framework.

export interface CabeceraHttp {
  key: string;
  value: string;
}

export function esAppUrlHttps(appUrl?: string): boolean {
  return typeof appUrl === 'string' && appUrl.trim().toLowerCase().startsWith('https://');
}

export function construirCabecerasSeguridad(
  entorno: Record<string, string | undefined> = {},
): CabeceraHttp[] {
  const esDesarrollo = entorno.NODE_ENV === 'development';
  const scriptSrc = esDesarrollo ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self' 'unsafe-inline'";
  const connectSrc = esDesarrollo ? "'self' ws: wss:" : "'self'";

  const csp = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

  const cabeceras: CabeceraHttp[] = [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'DENY' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    },
  ];

  if (esAppUrlHttps(entorno.APP_URL)) {
    cabeceras.push({
      key: 'Strict-Transport-Security',
      value: 'max-age=31536000; includeSubDomains',
    });
  }

  return cabeceras;
}
