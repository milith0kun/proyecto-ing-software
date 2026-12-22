import type { NextRequest } from 'next/server';
import { editarSesion } from '@/lib/controlador-sesiones';

export async function PUT(solicitud: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return editarSesion(solicitud, (await params).id);
}
