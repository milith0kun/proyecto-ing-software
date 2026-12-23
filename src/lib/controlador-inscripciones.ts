import { NextRequest, NextResponse } from 'next/server';
import { exigirAdministrador } from '@/lib/permisos';
import { obtenerSesion } from '@/lib/sesion';
import { NOMBRE_COOKIE } from '@/lib/autenticacion';
import { InscripcionError } from '@/lib/inscripcion-error';
import {
  cancelarInscripcionDeSesion,
  inscribirColaboradorEnSesion,
  listarInscripcionesDeSesion,
} from '@/lib/servicio-inscripciones';

async function atender(solicitud: NextRequest, accion: (usuarioId: string) => Promise<NextResponse>) {
  const rechazo = await exigirAdministrador(solicitud);
  if (rechazo) return rechazo;
  try {
    const usuario = await obtenerSesion(solicitud.cookies.get(NOMBRE_COOKIE)?.value);
    return await accion(usuario!.id);
  } catch (error) {
    if (error instanceof InscripcionError) {
      return NextResponse.json({ ok: false, error: error.message, detalles: error.detalles }, { status: error.status });
    }
    console.error('HU-017: error al procesar inscripción', error);
    return NextResponse.json({ ok: false, error: 'No pudimos procesar la inscripción.' }, { status: 503 });
  }
}

export function listarInscripcionesSesion(solicitud: NextRequest, sesionId: string) {
  return atender(solicitud, async () => NextResponse.json({ ok: true, inscritos: await listarInscripcionesDeSesion(sesionId) }, { headers: { 'Cache-Control': 'no-store' } }));
}

export function crearInscripcionSesion(solicitud: NextRequest, sesionId: string) {
  return atender(solicitud, async () => {
    const cuerpo = await solicitud.json().catch(() => null);
    const colaboradorId = typeof cuerpo?.colaboradorId === 'string' ? cuerpo.colaboradorId.trim() : '';
    if (!colaboradorId) {
      return NextResponse.json({ ok: false, error: 'Indica el colaborador.', detalles: { colaboradorId: 'Indica el colaborador.' } }, { status: 400 });
    }
    const resultado = await inscribirColaboradorEnSesion(sesionId, colaboradorId);
    return NextResponse.json({ ok: true, inscripcion: resultado.inscripcion, cupoLibre: resultado.cupoLibre }, { status: 201 });
  });
}

export function cancelarInscripcionSesion(solicitud: NextRequest, sesionId: string, inscripcionId: string) {
  return atender(solicitud, async usuarioId => {
    const resultado = await cancelarInscripcionDeSesion(sesionId, inscripcionId, usuarioId);
    return NextResponse.json({ ok: true, inscripcion: resultado.inscripcion, cupoLibre: resultado.cupoLibre });
  });
}
