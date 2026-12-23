import { NextRequest } from 'next/server';
import { manejarGetResumenAdminAsistencia } from '@/lib/controlador-asistencia';

export const dynamic = 'force-dynamic';

export async function GET(solicitud: NextRequest) {
  return manejarGetResumenAdminAsistencia(solicitud);
}
