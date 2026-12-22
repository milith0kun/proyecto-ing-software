import type { NextRequest } from 'next/server';
import { cancelarSesion } from '@/lib/controlador-sesiones';

export async function POST(solicitud: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return cancelarSesion(solicitud, (await params).id);
}
