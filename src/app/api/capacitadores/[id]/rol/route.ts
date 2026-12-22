import { NextRequest } from 'next/server';
import { manejarAsignarRolCapacitadorHttp } from '@/lib/controlador-capacitadores';

export const dynamic = 'force-dynamic';

export async function PATCH(
  solicitud: NextRequest,
  contexto: { params: Promise<{ id: string }> },
) {
  const { id } = await contexto.params;
  return manejarAsignarRolCapacitadorHttp(solicitud, id);
}
