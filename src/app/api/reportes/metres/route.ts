import { NextRequest, NextResponse } from 'next/server';
import { exigirAdministrador } from '@/lib/permisos';
import { listarDatosReporte, listarOpcionesReporte } from '@/lib/repositorio-reportes';
import { calcularMetricasReporte, generarCsvReporte, validarFiltrosReporte, type FiltrosReporte } from '@/lib/reportes';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const rechazo = await exigirAdministrador(request);
  if (rechazo) return rechazo;

  const filtros: FiltrosReporte = {
    areaId: request.nextUrl.searchParams.get('areaId')?.trim() || undefined,
    puestoId: request.nextUrl.searchParams.get('puestoId')?.trim() || undefined,
    desde: request.nextUrl.searchParams.get('desde')?.trim() || undefined,
    hasta: request.nextUrl.searchParams.get('hasta')?.trim() || undefined,
  };

  const errorFiltro = validarFiltrosReporte(filtros);
  if (errorFiltro) {
    return NextResponse.json({ ok: false, error: errorFiltro }, { status: 400 });
  }

  try {
    const [registros, opciones] = await Promise.all([
      listarDatosReporte(filtros),
      listarOpcionesReporte(),
    ]);
    const reporte = calcularMetricasReporte(registros as Parameters<typeof calcularMetricasReporte>[0], filtros);

    if (request.nextUrl.searchParams.get('formato') === 'csv') {
      const desde = filtros.desde ?? 'inicio';
      const hasta = filtros.hasta ?? 'actual';
      return new NextResponse(generarCsvReporte(reporte), {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="reporte-colaboradores-${desde}-${hasta}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    return NextResponse.json(
      { ok: true, datos: reporte, opciones },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('HU-015: error al calcular reportes', error);

    return NextResponse.json(
      { ok: false, error: 'No pudimos calcular los reportes de colaboradores.' },
      { status: 503 },
    );
  }
}
