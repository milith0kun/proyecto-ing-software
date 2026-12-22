import { NextRequest } from 'next/server';
import { manejarDesignarSesionHttp } from '@/lib/controlador-capacitadores';

export const dynamic = 'force-dynamic';

export async function PUT(
  solicitud: NextRequest,
  contexto: { params: Promise<{ sesionId: string }> },
) {
  const { sesionId } = await contexto.params;
  return manejarDesignarSesionHttp(solicitud, sesionId);
}
