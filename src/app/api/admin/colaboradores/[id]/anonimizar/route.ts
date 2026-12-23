import { NextRequest } from 'next/server';
import { manejarPostAnonimizarColaborador } from '@/lib/controlador-derechos-datos';

export const dynamic = 'force-dynamic';

export async function POST(
  solicitud: NextRequest,
  contexto: { params: Promise<{ id: string }> },
) {
  const { id } = await contexto.params;
  return manejarPostAnonimizarColaborador(solicitud, id);
}
