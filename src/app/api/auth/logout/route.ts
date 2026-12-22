import { NextRequest } from 'next/server';
import { manejarLogoutHttp } from '@/lib/acceso-http';

export async function POST(solicitud: NextRequest) {
  return manejarLogoutHttp(solicitud);
}
