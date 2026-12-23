import { NextRequest } from 'next/server';
import { cancelarInscripcionSesion } from '@/lib/controlador-inscripciones';

export const dynamic = 'force-dynamic';

export function DELETE(
  solicitud: NextRequest,
  { params }: { params: Promise<{ id: string; inscripcionId: string }> },
) {
  return params.then(({ id, inscripcionId }) => cancelarInscripcionSesion(solicitud, id, inscripcionId));
}
