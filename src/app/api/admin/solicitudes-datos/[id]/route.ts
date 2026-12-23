import { NextRequest } from 'next/server';
import { manejarPatchResolverSolicitud } from '@/lib/controlador-derechos-datos';

export const dynamic = 'force-dynamic';

export async function PATCH(
  solicitud: NextRequest,
  contexto: { params: Promise<{ id: string }> },
) {
  const { id } = await contexto.params;
  return manejarPatchResolverSolicitud(solicitud, id);
}
