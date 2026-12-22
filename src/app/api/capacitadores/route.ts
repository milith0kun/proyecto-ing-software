import { NextRequest } from 'next/server';
import { manejarListarCapacitadoresHttp } from '@/lib/controlador-capacitadores';

export const dynamic = 'force-dynamic';

export function GET(solicitud: NextRequest) {
  return manejarListarCapacitadoresHttp(solicitud);
}
