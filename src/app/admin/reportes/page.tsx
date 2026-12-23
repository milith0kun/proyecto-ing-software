'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CabeceraAdminCgb } from '@/components/institucional/CabeceraAdminCgb';

interface OpcionReporte {
  id: string;
  nombre: string;
  areaId?: string;
}

interface CapacitacionReporte {
  id: string;
  titulo: string;
  estado: 'COMPLETADA' | 'EN_CURSO' | 'PENDIENTE';
  completadaEn: string | null;
  nota: number | null;
  fechaNota: string | null;
}

interface ColaboradorReporte {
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

interface DatosReporte {
  kpis: { tasaFinalizacion: number; promedioNotas: number; colaboradoresRiesgo: number };
  colaboradores: ColaboradorReporte[];
}

const reporteInicial: DatosReporte = {
  kpis: { tasaFinalizacion: 0, promedioNotas: 0, colaboradoresRiesgo: 0 },
  colaboradores: [],
};

export default function PaginaReportes() {
  const [datos, setDatos] = useState<DatosReporte>(reporteInicial);
  const [areas, setAreas] = useState<OpcionReporte[]>([]);
  const [puestos, setPuestos] = useState<OpcionReporte[]>([]);
  const [areaId, setAreaId] = useState('');
  const [puestoId, setPuestoId] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [pagina, setPagina] = useState(1);
  const [seleccionado, setSeleccionado] = useState<ColaboradorReporte | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const parametros = new URLSearchParams();
      if (areaId) parametros.set('areaId', areaId);
      if (puestoId) parametros.set('puestoId', puestoId);
      if (desde) parametros.set('desde', desde);
      if (hasta) parametros.set('hasta', hasta);
      const respuesta = await fetch(`/api/reportes/metres?${parametros.toString()}`, { cache: 'no-store' });
      const resultado = await respuesta.json();
      if (!respuesta.ok || !resultado.ok) throw new Error(resultado.error || 'No se pudo cargar el reporte.');
      setDatos(resultado.datos);
      setAreas(resultado.opciones?.areas ?? []);
      setPuestos(resultado.opciones?.puestos ?? []);
      setPagina(1);
    } catch (errorCarga) {
      setError(errorCarga instanceof Error ? errorCarga.message : 'No se pudo conectar con el servidor.');
    } finally {
      setCargando(false);
    }
  }, [areaId, hasta, desde, puestoId]);

  useEffect(() => {
    const temporizador = window.setTimeout(() => { void cargar(); }, 0);
    return () => window.clearTimeout(temporizador);
  }, [cargar]);

  const puestosFiltrados = useMemo(
    () => areaId ? puestos.filter((puesto) => puesto.areaId === areaId) : puestos,
    [areaId, puestos],
  );

  const porPagina = 8;
  const totalPaginas = Math.max(1, Math.ceil(datos.colaboradores.length / porPagina));
  const visibles = datos.colaboradores.slice((pagina - 1) * porPagina, pagina * porPagina);

  function construirUrlCsv() {
    const parametros = new URLSearchParams({ formato: 'csv' });
    if (areaId) parametros.set('areaId', areaId);
    if (puestoId) parametros.set('puestoId', puestoId);
    if (desde) parametros.set('desde', desde);
    if (hasta) parametros.set('hasta', hasta);
    return `/api/reportes/metres?${parametros.toString()}`;
  }

  function exportar() {
    const enlace = document.createElement('a');
    enlace.href = construirUrlCsv();
    enlace.download = 'reporte-colaboradores.csv';
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
  }

  function fechaLegible(valor: string | null) {
    if (!valor) return 'Sin registro';
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime())
      ? 'Sin registro'
      : fecha.toLocaleDateString('es-PE', { timeZone: 'America/Lima' });
  }

  useEffect(() => {
    if (!seleccionado) return;
    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === 'Escape') setSeleccionado(null);
    }
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [seleccionado]);

  return (
    <div className="admin-shell">
      <CabeceraAdminCgb>
        <div className="admin-header__context">
          <span className="indicador-operativo" />
          <span>Avance y reportes de colaboradores</span>
        </div>
      </CabeceraAdminCgb>

      <main className="panel-admin" aria-label="Reportes de colaboradores">
        <section className="tarjeta-cgb">
          <div className="panel-admin__header panel-admin__header--between">
            <div>
              <p className="eyebrow">Supervisión ejecutiva</p>
              <h1>Reportes de inducción</h1>
            </div>
            <button type="button" className="boton-primario" onClick={exportar}>Exportar reporte CSV</button>
          </div>

          <div className="admin-filtros reporte-filtros">
            <div className="admin-campo">
              <label htmlFor="reporte-area"><span>Área</span></label>
              <select id="reporte-area" className="campo-formulario" value={areaId} onChange={(evento) => {
                setAreaId(evento.target.value);
                setPuestoId('');
              }}>
                <option value="">Todas las áreas</option>
                {areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}
              </select>
            </div>
            <div className="admin-campo">
              <label htmlFor="reporte-puesto"><span>Puesto</span></label>
              <select id="reporte-puesto" className="campo-formulario" value={puestoId} onChange={(evento) => setPuestoId(evento.target.value)}>
                <option value="">Todos los puestos</option>
                {puestosFiltrados.map((puesto) => <option key={puesto.id} value={puesto.id}>{puesto.nombre}</option>)}
              </select>
            </div>
            <div className="admin-campo">
              <label htmlFor="reporte-desde"><span>Desde</span></label>
              <input id="reporte-desde" type="date" className="campo-formulario" value={desde} onChange={(evento) => setDesde(evento.target.value)} />
            </div>
            <div className="admin-campo">
              <label htmlFor="reporte-hasta"><span>Hasta</span></label>
              <input id="reporte-hasta" type="date" className="campo-formulario" value={hasta} min={desde || undefined} onChange={(evento) => setHasta(evento.target.value)} />
            </div>
          </div>

          {error ? <div className="admin-alerta admin-alerta--error" role="alert">{error}</div> : null}

          <div className="reporte-kpis" aria-live="polite">
            <article className="reporte-kpi"><span>Tasa de finalización</span><strong>{datos.kpis.tasaFinalizacion}%</strong><div className="reporte-barra"><i style={{ width: `${datos.kpis.tasaFinalizacion}%` }} /></div></article>
            <article className="reporte-kpi"><span>Promedio de notas</span><strong>{datos.kpis.promedioNotas}</strong><small>sobre 100</small></article>
            <article className="reporte-kpi reporte-kpi--riesgo"><span>Colaboradores en riesgo</span><strong>{datos.kpis.colaboradoresRiesgo}</strong><small>{cargando ? 'Actualizando...' : 'requieren atención'}</small></article>
          </div>

          <div className="reporte-tabla-wrap">
            <table className="reporte-tabla">
              <thead><tr><th>Colaborador</th><th>Área / puesto</th><th>Ruta</th><th>Avance</th><th>Nota</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead>
              <tbody>
                {visibles.map((colaborador) => (
                  <tr key={colaborador.id}>
                    <td><strong>{colaborador.nombre}</strong><span>{colaborador.email}</span></td>
                    <td>{colaborador.area}<span>{colaborador.puesto}</span></td>
                    <td>{colaborador.ruta}</td>
                    <td><div className="reporte-avance"><b>{colaborador.progreso}%</b><div><i style={{ width: `${colaborador.progreso}%` }} /></div></div></td>
                    <td>{colaborador.promedioNotas === null ? '—' : `${colaborador.promedioNotas}/100`}</td>
                    <td>{colaborador.enRiesgo ? <span className="chip-riesgo">En riesgo</span> : <span className="chip-estable">En seguimiento</span>}</td>
                    <td><button type="button" className="boton-secundario boton-secundario--compacto" onClick={() => setSeleccionado(colaborador)}>Ver expediente</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!cargando && visibles.length === 0 ? <div className="admin-sin-resultados"><strong>Sin colaboradores para los filtros seleccionados</strong><span>Prueba ampliar el área o el rango de fechas.</span></div> : null}
          </div>

          <div className="reporte-paginacion">
            <button type="button" className="boton-secundario" disabled={pagina <= 1} onClick={() => setPagina((actual) => Math.max(1, actual - 1))}>Anterior</button>
            <span>Página {pagina} de {totalPaginas}</span>
            <button type="button" className="boton-secundario" disabled={pagina >= totalPaginas} onClick={() => setPagina((actual) => Math.min(totalPaginas, actual + 1))}>Siguiente</button>
          </div>
        </section>
      </main>

      {seleccionado ? (
        <div className="admin-dialog-backdrop" role="presentation" onMouseDown={(evento) => { if (evento.target === evento.currentTarget) setSeleccionado(null); }}>
          <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="expediente-titulo">
            <div className="admin-dialog__encabezado">
              <div><p className="kicker-cgb">Expediente individual</p><h2 id="expediente-titulo">{seleccionado.nombre}</h2><p>{seleccionado.email} · {seleccionado.area} · {seleccionado.puesto}</p></div>
              <button type="button" className="admin-dialog__cerrar" aria-label="Cerrar expediente" onClick={() => setSeleccionado(null)}>×</button>
            </div>
            <div className="reporte-expediente">
              {seleccionado.capacitaciones.map((capacitacion) => (
                <article key={capacitacion.id}>
                  <div><strong>{capacitacion.titulo}</strong><span>{capacitacion.estado === 'COMPLETADA' ? 'Completada' : capacitacion.estado === 'EN_CURSO' ? 'En curso' : 'Pendiente'}</span></div>
                  <dl><div><dt>Fecha de ejecución</dt><dd>{fechaLegible(capacitacion.completadaEn)}</dd></div><div><dt>Microtest</dt><dd>{capacitacion.nota === null ? 'Sin calificación' : `${capacitacion.nota}/100`}</dd></div><div><dt>Fecha de nota</dt><dd>{fechaLegible(capacitacion.fechaNota)}</dd></div></dl>
                </article>
              ))}
              {seleccionado.capacitaciones.length === 0 ? <p>No hay capacitaciones asignadas en la ruta de este colaborador.</p> : null}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
