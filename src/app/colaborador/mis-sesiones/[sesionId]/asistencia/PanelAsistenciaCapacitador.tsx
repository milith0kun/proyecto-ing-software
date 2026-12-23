'use client';

import { useEffect, useState } from 'react';
import {
  marcarAsistenciaCliente,
  obtenerNominaAsistenciaCliente,
  type EstadoAsistenciaDto,
  type NominaAsistenciaRespuestaDto,
} from '@/lib/asistencia-cliente';

function formatearFechaHoraLima(iso: string) {
  try {
    return new Intl.DateTimeFormat('es-PE', {
      timeZone: 'America/Lima',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function PanelAsistenciaCapacitador({ sesionId }: { sesionId: string }) {
  const [nomina, setNomina] = useState<NominaAsistenciaRespuestaDto | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardandoId, setGuardandoId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  useEffect(() => {
    let activo = true;
    obtenerNominaAsistenciaCliente(sesionId)
      .then(res => {
        if (!activo) return;
        setNomina(res);
        setError('');
      })
      .catch(err => {
        if (!activo) return;
        setError(err instanceof Error ? err.message : 'No pudimos cargar la nómina.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [sesionId]);

  const marcar = async (inscripcionId: string, estado: EstadoAsistenciaDto) => {
    setError('');
    setExito('');
    setGuardandoId(inscripcionId);
    try {
      await marcarAsistenciaCliente(sesionId, inscripcionId, estado);
      const actualizada = await obtenerNominaAsistenciaCliente(sesionId);
      setNomina(actualizada);
      setExito(`Asistencia marcada como ${estado}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos registrar la asistencia.');
    } finally {
      setGuardandoId(null);
    }
  };

  if (cargando) {
    return (
      <section className="tarjeta-cgb" aria-busy="true">
        <p>Cargando nómina de asistencia...</p>
      </section>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      {nomina && (
        <section className="colaborador-hero" aria-labelledby="titulo-asistencia-sesion">
          <p className="kicker-cgb">Control de asistencia · {nomina.sesion.estado}</p>
          <h1 id="titulo-asistencia-sesion">{nomina.sesion.capacitacionTitulo}</h1>
          <dl className="colaborador-datos">
            <div><dt>Inicio</dt><dd>{formatearFechaHoraLima(nomina.sesion.inicio)}</dd></div>
            <div><dt>Inscritos activos</dt><dd>{nomina.resumen.inscritosActivos}</dd></div>
            <div><dt>Presentes</dt><dd>{nomina.resumen.presentes}</dd></div>
            <div><dt>Asistencia</dt><dd>{nomina.resumen.porcentajeAsistencia} %</dd></div>
          </dl>
        </section>
      )}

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

      {nomina && (
        <section className="tarjeta-cgb" aria-labelledby="subtitulo-nomina">
          <h2 id="subtitulo-nomina">Inscritos activos</h2>
          {nomina.inscritos.length === 0 ? (
            <p>No hay colaboradores inscritos activos en esta sesión.</p>
          ) : (
            <ul style={{ display: 'grid', gap: '0.9rem', listStyle: 'none', padding: 0, marginTop: '0.75rem' }}>
              {nomina.inscritos.map(insc => (
                <li
                  key={insc.id}
                  style={{ border: '1px solid #e2e8f0', borderRadius: '0.75rem', padding: '1rem' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <strong>{insc.colaboradorNombre}</strong> · {insc.colaboradorEmail}
                    </div>
                    <span className="chip-estado">{insc.asistencia?.estado ?? 'SIN MARCAR'}</span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                    {(['PRESENTE', 'AUSENTE', 'JUSTIFICADO'] as const).map(opcion => (
                      <button
                        key={opcion}
                        type="button"
                        className={insc.asistencia?.estado === opcion ? 'boton-primario' : 'boton-secundario'}
                        disabled={guardandoId === insc.id}
                        onClick={() => void marcar(insc.id, opcion)}
                      >
                        {opcion}
                      </button>
                    ))}
                  </div>

                  {insc.asistencia && insc.asistencia.historial.length > 0 && (
                    <small style={{ display: 'block', marginTop: '0.5rem', color: '#475569' }}>
                      Correcciones registradas: {insc.asistencia.historial.length} (última:{' '}
                      {insc.asistencia.historial[insc.asistencia.historial.length - 1].estadoAnterior} →{' '}
                      {insc.asistencia.historial[insc.asistencia.historial.length - 1].estadoNuevo})
                    </small>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
