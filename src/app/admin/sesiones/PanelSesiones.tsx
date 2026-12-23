'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { CabeceraAdminCgb } from '@/components/institucional/CabeceraAdminCgb';

export interface CapacitadorOpcion {
  id: string;
  nombre: string;
  email: string;
}

interface ColaboradorInscripcion {
  id: string;
  nombre: string;
  email: string;
  estado: string;
  puesto?: { id: string; nombre: string } | null;
}

interface InscritoSesion {
  id: string;
  colaboradorId: string;
  nombre: string;
  email: string;
  estado: 'ACTIVA' | 'CANCELADA';
}

export interface SesionVista {
  id: string; capacitacionId: string; inicio: string; fin: string; modalidad: string;
  lugar: string | null; enlace: string | null; cupo: number; estado: string;
  motivoCancelacion: string | null; capacitacion: { titulo: string };
  capacitadorId?: string | null;
  capacitador?: { id: string; name: string | null; email: string } | null;
}

const ZONA = 'America/Lima';
const vacio = { capacitacionId: '', fecha: '', horaInicio: '', horaFin: '', modalidad: 'PRESENCIAL', lugar: '', enlace: '', cupo: '' };
const fecha = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: ZONA }); // AAAA-MM-DD
const hora = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit' });

export default function PanelSesiones({
  capacitaciones,
  sesiones,
  capacitadores = [],
}: {
  capacitaciones: { id: string; titulo: string }[];
  sesiones: SesionVista[];
  capacitadores?: CapacitadorOpcion[];
}) {
  const router = useRouter();
  const [form, setForm] = useState(vacio);
  const [editando, setEditando] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState<string | null>(null);
  const [motivo, setMotivo] = useState('');
  const [seleccionCap, setSeleccionCap] = useState<Record<string, string>>({});
  const [seleccionColaborador, setSeleccionColaborador] = useState<Record<string, string>>({});
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [aviso, setAviso] = useState('');
  const [pendiente, setPendiente] = useState(false);
  const [colaboradores, setColaboradores] = useState<ColaboradorInscripcion[]>([]);
  const [inscritos, setInscritos] = useState<Record<string, InscritoSesion[]>>({});
  const [ahora, setAhora] = useState<number>(0);

  async function enviar(url: string, method: string, cuerpo: unknown, exito: string) {
    setPendiente(true); setErrores({}); setAviso('');
    try {
      const respuesta = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
      const resultado = await respuesta.json();
      if (!respuesta.ok) { setErrores(resultado.detalles ?? {}); setAviso(resultado.error); return false; }
      setAviso(exito);
      router.refresh();
      return true;
    } catch {
      setAviso('No se pudo conectar con el servidor.');
      return false;
    } finally { setPendiente(false); }
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    const ok = await enviar(editando ? `/api/sesiones/${editando}` : '/api/sesiones', editando ? 'PUT' : 'POST', form, 'Sesión guardada.');
    if (ok) { setForm(vacio); setEditando(null); }
  }

  async function confirmarCancelacion(evento: FormEvent) {
    evento.preventDefault();
    if (await enviar(`/api/sesiones/${cancelando}/cancelar`, 'POST', { motivo }, 'Sesión cancelada.')) { setCancelando(null); setMotivo(''); }
  }

  function editar(s: SesionVista) {
    setEditando(s.id); setErrores({}); setAviso('');
    setForm({ capacitacionId: s.capacitacionId, fecha: fecha(s.inicio), horaInicio: hora(s.inicio), horaFin: hora(s.fin), modalidad: s.modalidad, lugar: s.lugar ?? '', enlace: s.enlace ?? '', cupo: String(s.cupo) });
  }

  const campo = (nombre: keyof typeof vacio, etiqueta: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm font-medium">
      {etiqueta}
      <input className="campo-formulario w-full" value={form[nombre]} onChange={e => setForm({ ...form, [nombre]: e.target.value })}
        aria-invalid={!!errores[nombre]} {...extra} />
      {errores[nombre] && <span className="block text-[#991B1B]">{errores[nombre]}</span>}
    </label>
  );

  async function cargarInscritos(sesionId: string) {
    try {
      const respuesta = await fetch(`/api/sesiones/${sesionId}/inscripciones`, { cache: 'no-store' });
      const resultado = await respuesta.json();
      if (respuesta.ok) setInscritos(actual => ({ ...actual, [sesionId]: resultado.inscritos ?? [] }));
    } catch {
      setAviso('No se pudo cargar la lista de inscritos.');
    }
  }

  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      void fetch('/api/colaboradores', { cache: 'no-store' })
        .then(respuesta => respuesta.json())
        .then(resultado => setColaboradores((resultado.datos ?? []).filter((item: ColaboradorInscripcion) => item.estado === 'ACTIVO')))
        .catch(() => setAviso('No se pudo cargar los colaboradores activos.'));
      sesiones.forEach(sesion => { if (sesion.estado === 'PROGRAMADA') void cargarInscritos(sesion.id); });
    }, 0);
    return () => window.clearTimeout(temporizador);
  }, [sesiones]);

  useEffect(() => {
    const inicial = window.setTimeout(() => setAhora(Date.now()), 0);
    const id = window.setInterval(() => setAhora(Date.now()), 60000);
    return () => {
      window.clearTimeout(inicial);
      window.clearInterval(id);
    };
  }, []);

  async function inscribir(sesionId: string) {
    const colaboradorId = seleccionColaborador[sesionId] ?? '';
    if (!colaboradorId) { setAviso('Selecciona un colaborador activo.'); return; }
    setPendiente(true);
    try {
      const respuesta = await fetch(`/api/sesiones/${sesionId}/inscripciones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ colaboradorId }),
      });
      const resultado = await respuesta.json();
      if (!respuesta.ok) { setAviso(resultado.error ?? 'No se pudo inscribir al colaborador.'); return; }
      setAviso(`Colaborador inscrito. Cupos libres: ${resultado.cupoLibre}.`);
      await cargarInscritos(sesionId);
      router.refresh();
    } catch {
      setAviso('No se pudo inscribir al colaborador.');
    } finally {
      setPendiente(false);
    }
  }

  async function cancelarInscripcion(sesionId: string, inscripcionId: string) {
    setPendiente(true);
    try {
      const respuesta = await fetch(`/api/sesiones/${sesionId}/inscripciones/${inscripcionId}`, { method: 'DELETE' });
      const resultado = await respuesta.json();
      if (!respuesta.ok) { setAviso(resultado.error ?? 'No se pudo cancelar la inscripción.'); return; }
      setAviso(`Inscripción cancelada. Cupos libres: ${resultado.cupoLibre}.`);
      await cargarInscritos(sesionId);
      router.refresh();
    } catch {
      setAviso('No se pudo cancelar la inscripción.');
    } finally {
      setPendiente(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FAFB] text-[#092A60]">
      <CabeceraAdminCgb>
        <nav aria-label="Navegación administrativa" className="flex gap-2">
          <Link href="/admin/colaboradores" className="boton-secundario">Colaboradores</Link>
          <Link href="/admin/organizacion" className="boton-secundario">Puestos de trabajo</Link>
          <Link href="/admin/capacitadores" className="boton-secundario">Capacitadores</Link>
          <Link href="/admin/capacitaciones" className="boton-secundario">Capacitaciones</Link>
        </nav>
      </CabeceraAdminCgb>
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-6">
        <h1 className="text-2xl font-bold">Sesiones de capacitación</h1>
        {aviso && <p role="status" className="rounded-xl border border-[#D8E2EE] bg-white px-4 py-3 text-sm">{aviso}</p>}

        <form onSubmit={guardar} className="bg-white rounded-2xl border border-[#D8E2EE] p-5 grid gap-4 sm:grid-cols-2" noValidate>
          <h2 className="text-lg font-semibold sm:col-span-2">{editando ? 'Editar sesión' : 'Programar sesión'}</h2>
          <label className="block text-sm font-medium sm:col-span-2">
            Capacitación
            <select className="campo-formulario w-full" value={form.capacitacionId} disabled={!!editando}
              onChange={e => setForm({ ...form, capacitacionId: e.target.value })}>
              <option value="">Elige una capacitación interna publicada</option>
              {capacitaciones.map(c => <option key={c.id} value={c.id}>{c.titulo}</option>)}
            </select>
            {errores.capacitacionId && <span className="block text-[#991B1B]">{errores.capacitacionId}</span>}
          </label>
          {campo('fecha', 'Fecha', { type: 'date' })}
          {campo('cupo', 'Cupo', { type: 'number', min: 1 })}
          {campo('horaInicio', 'Hora de inicio (Lima)', { type: 'time' })}
          {campo('horaFin', 'Hora de fin (Lima)', { type: 'time' })}
          <label className="block text-sm font-medium">
            Modalidad
            <select className="campo-formulario w-full" value={form.modalidad} onChange={e => setForm({ ...form, modalidad: e.target.value })}>
              <option value="PRESENCIAL">Presencial</option>
              <option value="VIRTUAL">Virtual</option>
            </select>
          </label>
          {form.modalidad === 'PRESENCIAL' ? campo('lugar', 'Lugar') : campo('enlace', 'Enlace (https)', { type: 'url' })}
          <div className="sm:col-span-2 flex gap-3">
            <button type="submit" className="boton-primario" disabled={pendiente}>{editando ? 'Guardar cambios' : 'Programar'}</button>
            {editando && <button type="button" className="boton-secundario" onClick={() => { setEditando(null); setForm(vacio); setErrores({}); }}>Descartar</button>}
          </div>
        </form>

        <section aria-label="Sesiones programadas" className="space-y-3">
          {sesiones.length === 0 && <p>Aún no hay sesiones.</p>}
          {sesiones.map(s => (
            <article key={s.id} className="bg-white rounded-2xl border border-[#D8E2EE] p-4 space-y-2">
              <h3 className="font-semibold">{s.capacitacion.titulo}</h3>
              <p className="text-sm">{fecha(s.inicio)} · {hora(s.inicio)}–{hora(s.fin)} · {s.modalidad === 'VIRTUAL' ? s.enlace : s.lugar} · cupo {s.cupo}</p>
              <p className="text-sm">Responsable: {s.capacitador ? (s.capacitador.name || s.capacitador.email) : 'Sin asignar'}</p>
              <p className="text-sm">{s.estado === 'CANCELADA' ? `Cancelada: ${s.motivoCancelacion}` : 'Programada'}</p>
              {s.estado === 'PROGRAMADA' && capacitadores.length > 0 && (
                <div className="flex flex-wrap gap-2 items-end">
                  <label className="text-sm font-medium">
                    Capacitador responsable
                    <select
                      className="campo-formulario w-full"
                      value={seleccionCap[s.id] ?? s.capacitadorId ?? ''}
                      onChange={e => setSeleccionCap({ ...seleccionCap, [s.id]: e.target.value })}
                    >
                      <option value="">Selecciona un capacitador</option>
                      {capacitadores.map(cap => (
                        <option key={cap.id} value={cap.id}>{cap.nombre} ({cap.email})</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="boton-secundario"
                    disabled={pendiente || !(seleccionCap[s.id] ?? s.capacitadorId) || (seleccionCap[s.id] ?? s.capacitadorId ?? '') === (s.capacitadorId ?? '')}
                    onClick={() => void enviar(`/api/capacitadores/sesiones/${s.id}`, 'PUT', { capacitadorId: seleccionCap[s.id] ?? s.capacitadorId }, 'Capacitador asignado a la sesión.')}
                  >
                    Asignar responsable
                  </button>
                </div>
              )}
              {s.estado === 'PROGRAMADA' && (
                <section aria-label={`Inscritos en ${s.capacitacion.titulo}`} className="rounded-xl border border-[#D8E2EE] p-3 space-y-3">
                  <div className="flex flex-wrap items-end gap-3">
                    <label className="text-sm font-medium flex-1 min-w-56">Colaborador activo
                      <select className="campo-formulario w-full" value={seleccionColaborador[s.id] ?? ''} onChange={e => setSeleccionColaborador(actual => ({ ...actual, [s.id]: e.target.value }))}>
                        <option value="">Selecciona un colaborador</option>
                        {colaboradores.map(colaborador => (
                          <option key={colaborador.id} value={colaborador.id}>
                            {colaborador.nombre} · {colaborador.puesto?.nombre ?? 'Sin puesto'} · {colaborador.email}
                          </option>
                        ))}
                      </select>
                    </label>
                    {colaboradores.length === 0 && (
                      <Link href="/admin/colaboradores" className="boton-secundario">Registrar o ver colaboradores</Link>
                    )}
                    <button type="button" className="boton-primario" disabled={pendiente || !seleccionColaborador[s.id] || colaboradores.length === 0 || (ahora > 0 && new Date(s.inicio).getTime() <= ahora)} onClick={() => inscribir(s.id)}>
                      {(ahora > 0 && new Date(s.inicio).getTime() <= ahora) ? 'Sesión iniciada' : 'Inscribir'}
                    </button>
                  </div>
                  <div>
                    <strong className="text-sm">Inscritos activos</strong>
                    {(inscritos[s.id] ?? []).length === 0
                      ? <p className="text-sm mt-2">No hay inscritos activos.</p>
                      : <ul className="mt-2 space-y-2">{(inscritos[s.id] ?? []).map(inscripcion => (
                          <li key={inscripcion.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F5F8FC] px-3 py-2">
                            <span className="text-sm"><strong>{inscripcion.nombre}</strong><br />{inscripcion.email}</span>
                            <button type="button" className="boton-secundario" disabled={pendiente} onClick={() => cancelarInscripcion(s.id, inscripcion.id)}>Cancelar inscripción</button>
                          </li>
                        ))}</ul>}
                  </div>
                </section>
              )}
              {s.estado === 'PROGRAMADA' && ahora > 0 && new Date(s.inicio).getTime() <= ahora && (
                <p className="text-sm">La sesión ya empezó: no se puede editar ni cancelar.</p>
              )}
              {s.estado === 'PROGRAMADA' && !(ahora > 0 && new Date(s.inicio).getTime() <= ahora) && (cancelando === s.id
                ? <form onSubmit={confirmarCancelacion} className="flex flex-wrap gap-3 items-end">
                    <label className="text-sm font-medium flex-1">Motivo
                      <input className="campo-formulario w-full" value={motivo} onChange={e => setMotivo(e.target.value)} autoFocus />
                    </label>
                    <button type="submit" className="boton-peligro" disabled={pendiente}>Confirmar cancelación</button>
                    <button type="button" className="boton-secundario" onClick={() => setCancelando(null)}>Volver</button>
                  </form>
                : <div className="flex gap-3">
                    <button type="button" className="boton-secundario" onClick={() => editar(s)}>Editar</button>
                    <button type="button" className="boton-peligro" onClick={() => { setCancelando(s.id); setMotivo(''); }}>Cancelar sesión</button>
                  </div>)}
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
