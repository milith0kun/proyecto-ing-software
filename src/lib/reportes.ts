export interface FiltrosReporte {
  areaId?: string;
  puestoId?: string;
  desde?: string;
  hasta?: string;
}

interface RegistroProgreso {
  capacitacionId: string;
  estado: string;
  completadaEn?: Date | string | null;
}

interface RegistroIntento {
  puntaje: number;
  enviadoEn?: Date | string | null;
  evaluacion?: { capacitacion?: { id: string; titulo: string } };
}

interface RegistroColaboradorReporte {
  id: string;
  nombre: string;
  email: string;
  estado: string;
  progreso?: number;
  puesto?: { id: string; nombre: string; area?: { id: string; nombre: string } } | null;
  rutaOnboarding?: {
    id: string;
    nombre?: string;
    titulo?: string;
    pasos?: Array<{ orden: number; obligatorio: boolean; capacitacion: { id: string; titulo: string } }>;
  } | null;
  user?: { progresos?: RegistroProgreso[]; intentosEvaluacion?: RegistroIntento[] } | null;
}

export interface CapacitacionReporte {
  id: string;
  titulo: string;
  estado: 'COMPLETADA' | 'EN_CURSO' | 'PENDIENTE';
  completadaEn: string | null;
  nota: number | null;
  fechaNota: string | null;
}

export interface ColaboradorReporte {
  id: string;
  nombre: string;
  email: string;
  estado: string;
  progreso: number;
  area: string;
  puesto: string;
  ruta: string;
  promedioNotas: number | null;
  enRiesgo: boolean;
  capacitaciones: CapacitacionReporte[];
}

export interface ReporteMetricas {
  kpis: {
    tasaFinalizacion: number;
    promedioNotas: number;
    colaboradoresRiesgo: number;
  };
  colaboradores: ColaboradorReporte[];
}

function fechaIso(valor: Date | string | null | undefined) {
  if (!valor) return null;
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha.toISOString();
}

function limiteLima(dia: string, inicio: boolean) {
  const hora = inicio ? '00:00:00.000' : '23:59:59.999';
  return new Date(`${dia}T${hora}-05:00`);
}

function dentroDeFechas(valor: Date | string | null | undefined, filtros: FiltrosReporte) {
  if (!valor || (!filtros.desde && !filtros.hasta)) return false;
  const fecha = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return false;
  if (filtros.desde && fecha < limiteLima(filtros.desde, true)) return false;
  if (filtros.hasta && fecha > limiteLima(filtros.hasta, false)) return false;
  return true;
}

export function agregarFiltrosReporte(registros: RegistroColaboradorReporte[], filtros: FiltrosReporte) {
  if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) return [];
  return registros.filter((registro) => {
    if (filtros.areaId && registro.puesto?.area?.id !== filtros.areaId) return false;
    if (filtros.puestoId && registro.puesto?.id !== filtros.puestoId) return false;
    if (filtros.desde || filtros.hasta) {
      const tieneActividadEnPeriodo = [
        ...(registro.user?.progresos ?? []).map((item) => item.completadaEn),
        ...(registro.user?.intentosEvaluacion ?? []).map((item) => item.enviadoEn),
      ].some((valor) => dentroDeFechas(valor, filtros));
      const corte = corteHistoricoLima(filtros);
      const progresos = registro.user?.progresos ?? [];
      const completadoAntesDelCorte = progresos.some((item) => {
        if (item.estado !== 'COMPLETADA' || !item.completadaEn || !corte) return false;
        const fecha = item.completadaEn instanceof Date ? item.completadaEn : new Date(item.completadaEn);
        return !Number.isNaN(fecha.getTime()) && fecha <= corte;
      });
      if (!tieneActividadEnPeriodo && !completadoAntesDelCorte) return false;
    }
    return true;
  });
}

export function calcularMetricasReporte(registros: RegistroColaboradorReporte[], filtros: FiltrosReporte = {}) {
  const filtrados = agregarFiltrosReporte(registros, filtros);
  let obligatorias = 0;
  let completadas = 0;
  const notas: number[] = [];

  const colaboradores: ColaboradorReporte[] = filtrados.map((registro) => {
    const pasos = (registro.rutaOnboarding?.pasos ?? []).filter((paso) => paso.obligatorio);
    const progresos = registro.user?.progresos ?? [];
    const intentos = registro.user?.intentosEvaluacion ?? [];
    const hayPeriodo = !!(filtros.desde || filtros.hasta);

    const corte = corteHistoricoLima(filtros);
    const progresosCorte = hayPeriodo && corte
      ? progresos.filter((item) => {
          if (item.estado === 'COMPLETADA') {
            if (!item.completadaEn) return false;
            const fecha = item.completadaEn instanceof Date ? item.completadaEn : new Date(item.completadaEn);
            return !Number.isNaN(fecha.getTime()) && fecha <= corte;
          }
          return true;
        })
      : progresos;
    const intentosPeriodo = hayPeriodo
      ? intentos.filter((item) => dentroDeFechas(item.enviadoEn, filtros))
      : intentos;

    const capacitaciones: CapacitacionReporte[] = pasos
      .slice()
      .sort((a, b) => a.orden - b.orden)
      .map((paso) => {
        const progreso = progresosCorte.find((item) => item.capacitacionId === paso.capacitacion.id);
        const intentosCapacitacion = intentosPeriodo.filter((item) => item.evaluacion?.capacitacion?.id === paso.capacitacion.id);
        const ultimoIntento = intentosCapacitacion
          .slice()
          .sort((a, b) => (fechaIso(b.enviadoEn) ?? '').localeCompare(fechaIso(a.enviadoEn) ?? ''))[0];
        if (paso.obligatorio) obligatorias += 1;
        if (progreso?.estado === 'COMPLETADA') completadas += 1;
        if (typeof ultimoIntento?.puntaje === 'number') notas.push(ultimoIntento.puntaje);

        return {
          id: paso.capacitacion.id,
          titulo: paso.capacitacion.titulo,
          estado: progreso?.estado === 'COMPLETADA' ? 'COMPLETADA' : progreso ? 'EN_CURSO' : 'PENDIENTE',
          completadaEn: fechaIso(progreso?.completadaEn),
          nota: typeof ultimoIntento?.puntaje === 'number' ? ultimoIntento.puntaje : null,
          fechaNota: fechaIso(ultimoIntento?.enviadoEn),
        };
      });

    const notasColaborador = capacitaciones.map((item) => item.nota).filter((nota): nota is number => typeof nota === 'number');
    const promedioNotas = notasColaborador.length
      ? Math.round(notasColaborador.reduce((total, nota) => total + nota, 0) / notasColaborador.length)
      : null;
    const progreso = pasos.length
      ? Math.round((capacitaciones.filter((item) => item.estado === 'COMPLETADA').length / pasos.length) * 100)
      : 0;
    const enRiesgo = progreso < 100 || (promedioNotas !== null && promedioNotas < 70);

    return {
      id: registro.id,
      nombre: registro.nombre,
      email: registro.email,
      estado: registro.estado,
      progreso,
      area: registro.puesto?.area?.nombre ?? 'Sin área',
      puesto: registro.puesto?.nombre ?? 'Sin puesto',
      ruta: registro.rutaOnboarding?.nombre ?? registro.rutaOnboarding?.titulo ?? 'Sin ruta',
      promedioNotas,
      enRiesgo,
      capacitaciones,
    };
  });

  const tasaFinalizacion = obligatorias ? Math.round((completadas / obligatorias) * 100) : 0;
  const promedioNotas = notas.length ? Math.round(notas.reduce((total, nota) => total + nota, 0) / notas.length) : 0;

  return {
    kpis: {
      tasaFinalizacion,
      promedioNotas,
      colaboradoresRiesgo: colaboradores.filter((item) => item.enRiesgo).length,
    },
    colaboradores,
  };
}

function escaparCsv(valor: string | number | null) {
  let texto = valor === null ? '' : String(valor);
  if (/^[=+\-@]/.test(texto)) texto = `'${texto}`;
  return /[",\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

export function generarCsvReporte(reporte: ReporteMetricas) {
  const filas = [
    ['Nombre', 'Correo', 'Área', 'Puesto', 'Avance %', 'Estado', 'Notas promedio', 'En riesgo'],
    ...reporte.colaboradores.map((colaborador) => [
      colaborador.nombre,
      colaborador.email,
      colaborador.area,
      colaborador.puesto,
      colaborador.progreso,
      colaborador.estado,
      colaborador.promedioNotas ?? '',
      colaborador.enRiesgo ? 'Sí' : 'No',
    ]),
  ];
  return `\uFEFF${filas.map((fila) => fila.map((valor) => escaparCsv(valor)).join(',')).join('\n')}\n`;
}

export function validarFiltrosReporte(filtros: FiltrosReporte): string | null {
  for (const valor of [filtros.desde, filtros.hasta]) {
    if (valor && !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return 'El rango de fechas debe usar el formato AAAA-MM-DD.';
    if (valor) {
      const fecha = new Date(`${valor}T00:00:00.000Z`);
      if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) return 'El rango de fechas no es válido.';
    }
  }
  if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) return 'La fecha inicial no puede ser posterior a la fecha final.';
  return null;
}

function corteHistoricoLima(filtros: FiltrosReporte) {
  if (filtros.hasta) return limiteLima(filtros.hasta, false);
  if (filtros.desde) return new Date();
  return null;
}
