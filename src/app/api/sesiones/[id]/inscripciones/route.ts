import { NextRequest } from 'next/server';
import { crearInscripcionSesion, listarInscripcionesSesion } from '@/lib/controlador-inscripciones';

export const dynamic = 'force-dynamic';

export function GET(solicitud: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return params.then(({ id }) => listarInscripcionesSesion(solicitud, id));
}

export function POST(solicitud: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return params.then(({ id }) => crearInscripcionSesion(solicitud, id));
}
