'use client';

import { useEffect, useState } from 'react';
import {
  obtenerResumenAsistenciaAdminCliente,
  type ResumenSesionAdminDto,
} from '@/lib/asistencia-cliente';
import { FORMULA_ASISTENCIA } from '@/lib/asistencia';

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

export function PanelResumenAsistenciaAdmin() {
  const [sesiones, setSesiones] = useState<ResumenSesionAdminDto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    obtenerResumenAsistenciaAdminCliente()
      .then(res => {
        if (!activo) return;
        setSesiones(res);
        setError('');
      })
      .catch(err => {
        if (!activo) return;
        setError(err instanceof Error ? err.message : 'No pudimos cargar el resumen.');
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
      <section className="colaborador-hero" aria-labelledby="titulo-admin-asistencia">
        <p className="kicker-cgb">Administración · Resumen de participación</p>
        <h1 id="titulo-admin-asistencia">Resumen de asistencia por sesión</h1>
        <p className="colaborador-hero__texto">
          Fórmula aplicada: <strong>{FORMULA_ASISTENCIA}</strong>. Sin inscritos activos muestra 0 %.
        </p>
      </section>

      {error && (
        <div role="alert" className="tarjeta-cgb" style={{ borderColor: '#b91c1c', color: '#991b1b' }}>
          {error}
        </div>
      )}

      <section className="tarjeta-cgb" aria-labelledby="subtitulo-resumen-sesiones">
        <h2 id="subtitulo-resumen-sesiones">Sesiones programadas</h2>
        {cargando ? (
          <p>Cargando resumen de asistencia...</p>
        ) : sesiones.length === 0 ? (
          <p>No hay sesiones registradas todavía.</p>
        ) : (
          <div style={{ overflowX: 'auto', marginTop: '0.75rem' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th scope="col" style={{ textAlign: 'left', padding: '0.5rem' }}>Capacitación</th>
                  <th scope="col" style={{ textAlign: 'left', padding: '0.5rem' }}>Inicio</th>
                  <th scope="col" style={{ textAlign: 'center', padding: '0.5rem' }}>Inscritos</th>
                  <th scope="col" style={{ textAlign: 'center', padding: '0.5rem' }}>Presentes</th>
                  <th scope="col" style={{ textAlign: 'center', padding: '0.5rem' }}>Ausentes</th>
                  <th scope="col" style={{ textAlign: 'center', padding: '0.5rem' }}>Justificados</th>
                  <th scope="col" style={{ textAlign: 'center', padding: '0.5rem' }}>% Asistencia</th>
                </tr>
              </thead>
              <tbody>
                {sesiones.map(s => (
                  <tr key={s.sesionId} style={{ borderTop: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '0.55rem' }}>{s.capacitacionTitulo}</td>
                    <td style={{ padding: '0.55rem' }}>{formatearFechaHoraLima(s.inicio)}</td>
                    <td style={{ textAlign: 'center', padding: '0.55rem' }}>{s.inscritosActivos}</td>
                    <td style={{ textAlign: 'center', padding: '0.55rem' }}>{s.presentes}</td>
                    <td style={{ textAlign: 'center', padding: '0.55rem' }}>{s.ausentes}</td>
                    <td style={{ textAlign: 'center', padding: '0.55rem' }}>{s.justificados}</td>
                    <td style={{ textAlign: 'center', padding: '0.55rem', fontWeight: 700 }}>
                      {s.porcentajeAsistencia} %
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
