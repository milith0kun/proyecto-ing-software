import { NextRequest } from 'next/server';
import { manejarGetMisDatos } from '@/lib/controlador-derechos-datos';

export const dynamic = 'force-dynamic';

export async function GET(solicitud: NextRequest) {
  return manejarGetMisDatos(solicitud);
}
