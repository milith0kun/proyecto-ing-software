import { NextRequest } from 'next/server';
import { manejarGetSolicitudPropia } from '@/lib/controlador-derechos-datos';

export const dynamic = 'force-dynamic';

export async function GET(
  solicitud: NextRequest,
  contexto: { params: Promise<{ id: string }> },
) {
  const { id } = await contexto.params;
  return manejarGetSolicitudPropia(solicitud, id);
}
