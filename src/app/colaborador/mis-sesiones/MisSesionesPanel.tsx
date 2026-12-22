'use client';

import { useEffect, useState } from 'react';

interface InscritoResumen {
  nombre: string;
  email: string;
}

interface MiSesion {
  id: string;
  capacitacionId: string;
  capacitacionTitulo: string;
  estado: string;
  inicio: string;
  fin: string;
  modalidad: string | null;
  lugarOEnlace: string | null;
  inscritos: InscritoResumen[];
}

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
  const [sesiones, setSesiones] = useState<MiSesion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarMisSesiones = async () => {
    setCargando(true);
    setError('');
    try {
      const respuesta = await fetch('/api/colaborador/mis-sesiones', { cache: 'no-store' });
      const datos = await respuesta.json();
      if (!respuesta.ok || !datos.ok) {
        throw new Error(datos.error || 'No pudimos cargar tus sesiones asignadas.');
      }
      setSesiones(Array.isArray(datos.sesiones) ? datos.sesiones : []);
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

          <h3>Inscritos activos ({sesion.inscritos.length})</h3>
          {sesion.inscritos.length === 0 ? (
            <p>Todavía no hay colaboradores inscritos en esta sesión.</p>
          ) : (
            <div className="tabla-admin tabla-admin--compact">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Nombre</th>
                    <th scope="col">Correo</th>
                  </tr>
                </thead>
                <tbody>
                  {sesion.inscritos.map((inscrito) => (
                    <tr key={inscrito.email}>
                      <td>{inscrito.nombre}</td>
                      <td>{inscrito.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
