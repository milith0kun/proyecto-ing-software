import { NextRequest } from 'next/server';
import { manejarMisSesionesHttp } from '@/lib/controlador-capacitadores';

export const dynamic = 'force-dynamic';

export function GET(solicitud: NextRequest) {
  return manejarMisSesionesHttp(solicitud);
}
