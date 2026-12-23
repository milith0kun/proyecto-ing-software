import { NextRequest } from 'next/server';
import {
  manejarGetSolicitudesPropias,
  manejarPostSolicitudPropia,
} from '@/lib/controlador-derechos-datos';

export const dynamic = 'force-dynamic';

export async function GET(solicitud: NextRequest) {
  return manejarGetSolicitudesPropias(solicitud);
}

export async function POST(solicitud: NextRequest) {
  return manejarPostSolicitudPropia(solicitud);
}
