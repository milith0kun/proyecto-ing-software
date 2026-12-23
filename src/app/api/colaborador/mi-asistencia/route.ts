import { NextRequest } from 'next/server';
import { manejarGetMiAsistencia } from '@/lib/controlador-asistencia';

export const dynamic = 'force-dynamic';

export async function GET(solicitud: NextRequest) {
  return manejarGetMiAsistencia(solicitud);
}
