'use client';

import { useEffect, useState } from 'react';
import {
  obtenerMiAsistenciaCliente,
  type MiAsistenciaItemDto,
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

export function PanelMiAsistencia() {
  const [lista, setLista] = useState<MiAsistenciaItemDto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    obtenerMiAsistenciaCliente()
      .then(res => {
        if (!activo) return;
        setLista(res);
        setError('');
      })
      .catch(err => {
        if (!activo) return;
        setError(err instanceof Error ? err.message : 'No pudimos cargar tu asistencia.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <section className="colaborador-hero" aria-labelledby="titulo-mi-asistencia">
        <p className="kicker-cgb">CGB Academy · Registro personal</p>
        <h1 id="titulo-mi-asistencia">Mi asistencia</h1>
        <p className="colaborador-hero__texto">
          Consulta el estado de tu asistencia en las sesiones de capacitación en las que estás
          inscrito. Solo tú puedes ver este registro.
        </p>
      </section>

      {error && (
        <div role="alert" className="tarjeta-cgb" style={{ borderColor: '#b91c1c', color: '#991b1b' }}>
          {error}
        </div>
      )}

      <section className="tarjeta-cgb" aria-labelledby="subtitulo-sesiones-propias">
        <h2 id="subtitulo-sesiones-propias">Mis sesiones inscritas</h2>
        {cargando ? (
          <p>Cargando tu historial de asistencia...</p>
        ) : lista.length === 0 ? (
          <p>Aún no tienes inscripciones activas en sesiones programadas.</p>
        ) : (
          <ul style={{ display: 'grid', gap: '0.85rem', listStyle: 'none', padding: 0, marginTop: '0.75rem' }}>
            {lista.map(item => (
              <li
                key={item.inscripcionId}
                style={{ border: '1px solid #e2e8f0', borderRadius: '0.75rem', padding: '1rem' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <strong>{item.capacitacionTitulo}</strong>
                  <span className="chip-estado">{item.estadoAsistencia}</span>
                </div>
                <small style={{ color: '#475569', display: 'block', marginTop: '0.35rem' }}>
                  Inicio: {formatearFechaHoraLima(item.inicio)} · Modalidad: {item.modalidad}
                  {item.registradoEn ? ` · Registrado: ${formatearFechaHoraLima(item.registradoEn)}` : ''}
                </small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
