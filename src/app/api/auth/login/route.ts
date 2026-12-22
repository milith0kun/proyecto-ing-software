import { NextRequest } from 'next/server';
import { manejarLoginHttp } from '@/lib/acceso-http';

export async function POST(solicitud: NextRequest) {
  return manejarLoginHttp(solicitud);
}
