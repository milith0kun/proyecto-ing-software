import { NextRequest } from 'next/server';
import { manejarDetalleMiSesionHttp } from '@/lib/controlador-capacitadores';

export const dynamic = 'force-dynamic';

export async function GET(
  solicitud: NextRequest,
  contexto: { params: Promise<{ sesionId: string }> },
) {
  const { sesionId } = await contexto.params;
  return manejarDetalleMiSesionHttp(solicitud, sesionId);
}
