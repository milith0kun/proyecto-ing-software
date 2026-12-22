'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  crearSolicitudCliente,
  obtenerMisDatosCliente,
  type MisDatosDto,
} from '@/lib/derechos-datos-cliente';

function formatearFecha(valor: string | null) {
  if (!valor) return '—';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? valor : fecha.toLocaleString('es-PE');
}

export function PanelMisDatos() {
  const [datos, setDatos] = useState<MisDatosDto | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [tipo, setTipo] = useState<'RECTIFICACION' | 'CANCELACION' | 'OPOSICION'>('RECTIFICACION');
  const [detalle, setDetalle] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cargar = async () => {
    try {
      const res = await obtenerMisDatosCliente();
      setDatos(res);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar tus datos.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    let activo = true;
    obtenerMisDatosCliente()
      .then(res => {
        if (!activo) return;
        setDatos(res);
        setError('');
      })
      .catch(err => {
        if (!activo) return;
        setError(err instanceof Error ? err.message : 'No pudimos cargar tus datos.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  const enviarSolicitud = async (evento: FormEvent) => {
    evento.preventDefault();
    setError('');
    setExito('');
    setEnviando(true);
    try {
      await crearSolicitudCliente({ tipo, detalle });
      setDetalle('');
      setExito('Tu solicitud fue registrada en estado PENDIENTE.');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos registrar la solicitud.');
    } finally {
      setEnviando(false);
    }
  };

  if (cargando) {
    return (
      <section className="tarjeta-cgb" aria-busy="true">
        <p>Cargando tus datos personales...</p>
      </section>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <section className="colaborador-hero" aria-labelledby="titulo-mis-datos">
        <p className="kicker-cgb">Ley N.º 29733 · Derechos sobre datos personales</p>
        <h1 id="titulo-mis-datos">Mis datos y solicitudes</h1>
        <p className="colaborador-hero__texto">
          Consulta y descarga en formato JSON toda la información que CGB Academy conserva sobre tu
          cuenta, o registra una solicitud de rectificación, cancelación u oposición.
        </p>
        <div style={{ marginTop: '1rem' }}>
          <a
            href="/api/colaborador/mis-datos?descargar=1"
            className="boton-primario"
            download="mis-datos-cgb.json"
          >
            Descargar mis datos (JSON)
          </a>
        </div>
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

      {datos && (
        <>
          <section className="tarjeta-cgb" aria-labelledby="subtitulo-resumen-datos">
            <h2 id="subtitulo-resumen-datos">Resumen de datos guardados</h2>
            <dl className="colaborador-datos">
              <div><dt>Nombre</dt><dd>{datos.colaborador?.nombre ?? datos.cuenta.nombre ?? '—'}</dd></div>
              <div><dt>Correo</dt><dd>{datos.cuenta.email}</dd></div>
              <div><dt>Puesto</dt><dd>{datos.colaborador?.puesto ?? 'Sin asignar'}</dd></div>
              <div><dt>Ruta de onboarding</dt><dd>{datos.colaborador?.rutaAsignada ?? 'Sin asignar'}</dd></div>
              <div><dt>Capacitaciones con avance</dt><dd>{datos.progresos.length}</dd></div>
              <div><dt>Intentos de microtest</dt><dd>{datos.intentosMicrotest.length}</dd></div>
              <div><dt>Aceptaciones de aviso</dt><dd>{datos.aceptacionesAviso.length}</dd></div>
            </dl>
          </section>

          <section className="tarjeta-cgb" aria-labelledby="subtitulo-nueva-solicitud">
            <h2 id="subtitulo-nueva-solicitud">Registrar solicitud sobre mis datos</h2>
            <form onSubmit={enviarSolicitud} style={{ display: 'grid', gap: '1rem', marginTop: '0.75rem' }}>
              <div>
                <label htmlFor="tipo-solicitud" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Tipo de derecho
                </label>
                <select
                  id="tipo-solicitud"
                  value={tipo}
                  onChange={e => setTipo(e.target.value as 'RECTIFICACION' | 'CANCELACION' | 'OPOSICION')}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }}
                >
                  <option value="RECTIFICACION">Rectificación (corregir datos inexactos)</option>
                  <option value="CANCELACION">Cancelación (suprimir o dar de baja datos)</option>
                  <option value="OPOSICION">Oposición (limitar un tratamiento específico)</option>
                </select>
              </div>

              <div>
                <label htmlFor="detalle-solicitud" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Detalle de tu solicitud (mínimo 10 caracteres)
                </label>
                <textarea
                  id="detalle-solicitud"
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={4}
                  value={detalle}
                  onChange={e => setDetalle(e.target.value)}
                  placeholder="Describe qué dato deseas corregir, cancelar u oponerte..."
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <button type="submit" className="boton-primario" disabled={enviando}>
                  {enviando ? 'Enviando solicitud...' : 'Enviar solicitud'}
                </button>
              </div>
            </form>
          </section>

          <section className="tarjeta-cgb" aria-labelledby="subtitulo-historial-solicitudes">
            <h2 id="subtitulo-historial-solicitudes">Historial de mis solicitudes</h2>
            {datos.solicitudesDerechos.length === 0 ? (
              <p>Aún no registraste solicitudes sobre tus datos.</p>
            ) : (
              <ul style={{ display: 'grid', gap: '0.75rem', listStyle: 'none', padding: 0, marginTop: '0.75rem' }}>
                {datos.solicitudesDerechos.map(sol => (
                  <li
                    key={sol.id}
                    style={{ border: '1px solid #e2e8f0', borderRadius: '0.75rem', padding: '0.9rem' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <strong>{sol.tipo}</strong>
                      <span className="chip-estado">{sol.estado}</span>
                    </div>
                    <p style={{ margin: '0.4rem 0' }}>{sol.detalle}</p>
                    <small style={{ color: '#475569' }}>
                      Registrada: {formatearFecha(sol.createdAt)}
                      {sol.resueltoEn ? ` · Resuelta: ${formatearFecha(sol.resueltoEn)}` : ''}
                    </small>
                    {sol.motivoResolucion && (
                      <p style={{ marginTop: '0.4rem', fontSize: '0.92rem' }}>
                        <strong>Respuesta:</strong> {sol.motivoResolucion}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
