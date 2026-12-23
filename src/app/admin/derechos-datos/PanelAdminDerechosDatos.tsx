'use client';

import { useEffect, useState } from 'react';
import {
  anonimizarColaboradorCliente,
  darDeBajaColaboradorCliente,
  obtenerPanelAdminDerechosCliente,
  resolverSolicitudCliente,
  type ColaboradorGestionDto,
  type SolicitudDerechosAdminDto,
} from '@/lib/derechos-datos-cliente';

function formatearFecha(valor: string | null) {
  if (!valor) return '—';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? valor : fecha.toLocaleString('es-PE');
}

function etiquetaEstadoColaborador(estado: string) {
  if (estado === 'ACTIVO') return 'Activo';
  if (estado === 'EN_PROGRESO') return 'En progreso';
  if (estado === 'DESACTIVADO') return 'Dado de baja (Desactivado)';
  if (estado === 'ANONIMIZADO') return 'Anonimizado (Irreversible)';
  return 'Pendiente de activación';
}

export function PanelAdminDerechosDatos() {
  const [solicitudes, setSolicitudes] = useState<SolicitudDerechosAdminDto[]>([]);
  const [colaboradores, setColaboradores] = useState<ColaboradorGestionDto[]>([]);
  const [plazoDias, setPlazoDias] = useState(365);
  const [filtroEstado, setFiltroEstado] = useState('TODAS');
  const [motivosSol, setMotivosSol] = useState<Record<string, string>>({});
  const [motivosBaja, setMotivosBaja] = useState<Record<string, string>>({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cargar = async (estado = filtroEstado) => {
    try {
      const res = await obtenerPanelAdminDerechosCliente(estado);
      setSolicitudes(res.solicitudes);
      setColaboradores(res.colaboradores);
      setPlazoDias(res.plazoConservacionDias);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar el panel.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    let activo = true;
    obtenerPanelAdminDerechosCliente(filtroEstado)
      .then(res => {
        if (!activo) return;
        setSolicitudes(res.solicitudes);
        setColaboradores(res.colaboradores);
        setPlazoDias(res.plazoConservacionDias);
        setError('');
      })
      .catch(err => {
        if (!activo) return;
        setError(err instanceof Error ? err.message : 'No pudimos cargar el panel.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [filtroEstado]);

  const resolver = async (id: string, estado: 'ATENDIDA' | 'RECHAZADA') => {
    setError('');
    setExito('');
    try {
      await resolverSolicitudCliente(id, {
        estado,
        motivoResolucion: motivosSol[id] ?? '',
      });
      setExito(`Solicitud marcada como ${estado}.`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos resolver la solicitud.');
    }
  };

  const darDeBaja = async (colaboradorId: string) => {
    setError('');
    setExito('');
    try {
      await darDeBajaColaboradorCliente(colaboradorId, motivosBaja[colaboradorId] ?? '');
      setExito('Colaborador dado de baja y sesiones activas revocadas.');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos dar de baja al colaborador.');
    }
  };

  const anonimizar = async (colaboradorId: string) => {
    setError('');
    setExito('');
    try {
      await anonimizarColaboradorCliente(colaboradorId);
      setExito('Colaborador anonimizado de forma irreversible.');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos anonimizar al colaborador.');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <section className="colaborador-hero" aria-labelledby="titulo-admin-derechos">
        <p className="kicker-cgb">Administración · Privacidad y ciclo de vida</p>
        <h1 id="titulo-admin-derechos">Solicitudes de derechos y bajas de colaboradores</h1>
        <p className="colaborador-hero__texto">
          Resuelve solicitudes ARCO, gestiona bajas con revocación inmediata de sesión y ejecuta la
          anonimización manual una vez cumplido el plazo de conservación vigente ({plazoDias} días).
        </p>
      </section>

      {error && (
        <div role="alert" className="tarjeta-cgb" style={{ borderColor: '#b91c1c', color: '#991b1b' }}>
          {error}
        </div>
      )}
      {exito && (
        <div role="status" className="tarjeta-cgb" style={{ borderColor: '#0f766e', color: '#115e59' }}>
          {exito}
        </div>
      )}

      <section className="tarjeta-cgb" aria-labelledby="subtitulo-solicitudes-admin">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <h2 id="subtitulo-solicitudes-admin">Solicitudes ARCO</h2>
          <label>
            <span style={{ marginRight: '0.5rem' }}>Estado:</span>
            <select
              value={filtroEstado}
              onChange={e => setFiltroEstado(e.target.value)}
              style={{ padding: '0.45rem', borderRadius: '0.4rem', border: '1px solid #cbd5e1' }}
            >
              <option value="TODAS">Todas</option>
              <option value="PENDIENTE">Pendientes</option>
              <option value="ATENDIDA">Atendidas</option>
              <option value="RECHAZADA">Rechazadas</option>
            </select>
          </label>
        </div>

        {cargando ? (
          <p>Cargando solicitudes...</p>
        ) : solicitudes.length === 0 ? (
          <p>No hay solicitudes en este filtro.</p>
        ) : (
          <ul style={{ display: 'grid', gap: '0.9rem', listStyle: 'none', padding: 0, marginTop: '0.75rem' }}>
            {solicitudes.map(sol => (
              <li
                key={sol.id}
                style={{ border: '1px solid #e2e8f0', borderRadius: '0.75rem', padding: '1rem' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <strong>{sol.tipo} — {sol.solicitanteNombre} ({sol.solicitanteEmail})</strong>
                  <span className="chip-estado">{sol.estado}</span>
                </div>
                <p style={{ margin: '0.45rem 0' }}>{sol.detalle}</p>
                <small style={{ color: '#475569' }}>
                  Creada: {formatearFecha(sol.createdAt)}
                  {sol.resueltoEn ? ` · Resuelta: ${formatearFecha(sol.resueltoEn)}` : ''}
                </small>

                {sol.estado === 'PENDIENTE' ? (
                  <div style={{ display: 'grid', gap: '0.5rem', marginTop: '0.75rem' }}>
                    <input
                      type="text"
                      aria-label={`Motivo de resolución para ${sol.solicitanteNombre}`}
                      placeholder="Motivo de resolución (mínimo 5 caracteres)..."
                      value={motivosSol[sol.id] ?? ''}
                      onChange={e => setMotivosSol(prev => ({ ...prev, [sol.id]: e.target.value }))}
                      style={{ width: '100%', padding: '0.55rem', borderRadius: '0.45rem', border: '1px solid #cbd5e1' }}
                    />
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button type="button" className="boton-primario" onClick={() => void resolver(sol.id, 'ATENDIDA')}>
                        Marcar como atendida
                      </button>
                      <button type="button" className="boton-secundario" onClick={() => void resolver(sol.id, 'RECHAZADA')}>
                        Rechazar solicitud
                      </button>
                    </div>
                  </div>
                ) : (
                  sol.motivoResolucion && (
                    <p style={{ marginTop: '0.5rem' }}>
                      <strong>Motivo registrado:</strong> {sol.motivoResolucion}
                    </p>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tarjeta-cgb" aria-labelledby="subtitulo-bajas-admin">
        <h2 id="subtitulo-bajas-admin">Bajas y anonimización de colaboradores</h2>
        {colaboradores.length === 0 ? (
          <p>No hay colaboradores registrados.</p>
        ) : (
          <ul style={{ display: 'grid', gap: '0.9rem', listStyle: 'none', padding: 0, marginTop: '0.75rem' }}>
            {colaboradores.map(col => (
              <li
                key={col.id}
                style={{ border: '1px solid #e2e8f0', borderRadius: '0.75rem', padding: '1rem' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <strong>{col.nombre}</strong> · {col.email}
                  </div>
                  <span className="chip-estado">{etiquetaEstadoColaborador(col.estado)}</span>
                </div>
                <small style={{ color: '#475569', display: 'block', marginTop: '0.3rem' }}>
                  Puesto: {col.puestoNombre ?? 'Sin puesto'}
                  {col.desactivadoEn ? ` · Baja: ${formatearFecha(col.desactivadoEn)}` : ''}
                  {col.anonimizadoEn ? ` · Anonimizado: ${formatearFecha(col.anonimizadoEn)}` : ''}
                </small>

                {col.estado !== 'DESACTIVADO' && col.estado !== 'ANONIMIZADO' && (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                    <input
                      type="text"
                      aria-label={`Motivo de baja para ${col.nombre}`}
                      placeholder="Motivo de baja (mínimo 5 caracteres)..."
                      value={motivosBaja[col.id] ?? ''}
                      onChange={e => setMotivosBaja(prev => ({ ...prev, [col.id]: e.target.value }))}
                      style={{ flex: '1 1 240px', padding: '0.5rem', borderRadius: '0.45rem', border: '1px solid #cbd5e1' }}
                    />
                    <button type="button" className="boton-secundario" onClick={() => void darDeBaja(col.id)}>
                      Dar de baja
                    </button>
                  </div>
                )}

                {col.estado === 'DESACTIVADO' && (
                  <div style={{ marginTop: '0.75rem' }}>
                    <button type="button" className="boton-primario" onClick={() => void anonimizar(col.id)}>
                      Anonimizar datos (irreversible)
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
