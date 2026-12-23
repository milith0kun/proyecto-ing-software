import { NextRequest } from 'next/server';
import {
  manejarGetAsistenciaSesion,
  manejarPutAsistenciaSesion,
} from '@/lib/controlador-asistencia';

export const dynamic = 'force-dynamic';

export async function GET(
  solicitud: NextRequest,
  contexto: { params: Promise<{ id: string }> },
) {
  const { id } = await contexto.params;
  return manejarGetAsistenciaSesion(solicitud, id);
}

export async function PUT(
  solicitud: NextRequest,
  contexto: { params: Promise<{ id: string }> },
) {
  const { id } = await contexto.params;
  return manejarPutAsistenciaSesion(solicitud, id);
}
