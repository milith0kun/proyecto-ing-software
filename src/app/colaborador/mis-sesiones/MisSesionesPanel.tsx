'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  consultarMisSesionesAsignadas,
  type MiSesionCliente,
} from '@/lib/capacitadores-cliente';

function formatearFechaHoraLima(iso: string): string {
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

export default function MisSesionesPanel() {
  const [sesiones, setSesiones] = useState<MiSesionCliente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarMisSesiones = async () => {
    setCargando(true);
    setError('');
    try {
      const lista = await consultarMisSesionesAsignadas();
      setSesiones(lista);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo conectar con el servidor.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      void cargarMisSesiones();
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  if (cargando) {
    return (
      <section className="tarjeta-cgb" aria-busy="true">
        <p>Cargando tus sesiones asignadas...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="tarjeta-cgb" role="alert">
        <h2>No pudimos cargar tus sesiones</h2>
        <p>{error}</p>
        <button type="button" className="boton-secundario" onClick={() => void cargarMisSesiones()}>
          Reintentar
        </button>
      </section>
    );
  }

  if (sesiones.length === 0) {
    return (
      <section className="tarjeta-cgb">
        <h2>Aún no tienes sesiones asignadas</h2>
        <p>
          Cuando administración te designe como responsable de una sesión programada, aparecerá aquí
          junto con la nómina de colaboradores inscritos.
        </p>
      </section>
    );
  }

  return (
    <section className="colaborador-tarjetas" aria-label="Listado de sesiones asignadas">
      {sesiones.map((sesion) => (
        <article key={sesion.id} className="tarjeta-cgb">
          <p className="kicker-cgb">{sesion.estado}</p>
          <h2>{sesion.capacitacionTitulo}</h2>
          <dl className="colaborador-datos">
            <div>
              <dt>Inicio</dt>
              <dd>{formatearFechaHoraLima(sesion.inicio)}</dd>
            </div>
            <div>
              <dt>Fin</dt>
              <dd>{formatearFechaHoraLima(sesion.fin)}</dd>
            </div>
            {sesion.modalidad ? (
              <div>
                <dt>Modalidad</dt>
                <dd>{sesion.modalidad}</dd>
              </div>
            ) : null}
            {sesion.lugarOEnlace ? (
              <div>
                <dt>Ubicación / enlace</dt>
                <dd>{sesion.lugarOEnlace}</dd>
              </div>
            ) : null}
          </dl>

          <h3 className="mt-4 font-semibold">Inscritos activos ({sesion.inscritos.length})</h3>
          {sesion.inscritos.length === 0 ? (
            <p className="mt-2 text-sm">Todavía no hay colaboradores inscritos en esta sesión.</p>
          ) : (
            <div className="tabla-admin tabla-admin--compact overflow-x-auto mt-2">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D8E2EE]">
                    <th scope="col" className="py-2.5 pr-4 font-semibold">Nombre</th>
                    <th scope="col" className="py-2.5 font-semibold">Correo</th>
                  </tr>
                </thead>
                <tbody>
                  {sesion.inscritos.map((inscrito) => (
                    <tr key={inscrito.email} className="border-b border-[#EEF2F7] last:border-b-0">
                      <td className="py-2.5 pr-4 align-top font-medium">{inscrito.nombre}</td>
                      <td className="py-2.5 align-top break-all sm:break-normal">{inscrito.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ marginTop: '0.85rem' }}>
            <Link
              href={`/colaborador/mis-sesiones/${sesion.id}/asistencia`}
              className="boton-primario"
            >
              Tomar asistencia
            </Link>
          </div>
        </article>
      ))}
    </section>
  );
}
