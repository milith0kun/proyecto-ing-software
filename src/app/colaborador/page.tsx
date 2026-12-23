import Link from 'next/link';
import { usuarioConAviso } from '@/lib/sesion';
import { CerrarSesion } from '@/components/cerrar-sesion';
import { MarcaCgb } from '@/components/institucional/MarcaCgb';
import { PieCgb } from '@/components/institucional/PieCgb';
import { UnidadesCgb } from '@/components/institucional/UnidadesCgb';
import MiOnboardingPanel from './MiOnboardingPanel';

export default async function PaginaColaborador() {
  const usuario = await usuarioConAviso();

  const nombre = usuario.name || usuario.email;

  return (
    <>
      <header className="admin-header">
        <div className="admin-header__inner">
          <MarcaCgb />
          <CerrarSesion />
        </div>
      </header>

      <main className="colaborador-main">
        <section className="colaborador-hero" aria-labelledby="titulo-colaborador">
          <p className="kicker-cgb">CGB Academy · Área interna</p>
          <h1 id="titulo-colaborador">Bienvenido, {nombre}</h1>
          <p className="colaborador-hero__texto">
            Has accedido a tu espacio de colaborador. Desde aquí podrás seguir tus rutas de inducción
            y capacitaciones internas a medida que se habiliten.
          </p>
          <dl className="colaborador-datos">
            <div><dt>Cuenta</dt><dd>{usuario.email}</dd></div>
            <div><dt>Rol</dt><dd>{usuario.role === 'CAPACITADOR' ? 'Capacitador' : 'Colaborador'}</dd></div>
            <div><dt>Estado</dt><dd>Sesión activa</dd></div>
          </dl>
        </section>

        <section className="colaborador-tarjetas" aria-label="Accesos disponibles">
          <article className="tarjeta-cgb">
            <h2>Catálogo público</h2>
            <p>Explora las capacitaciones abiertas de CIIP, GEOMINA y BIOMEDIC.</p>
            <Link href="/capacitaciones" className="boton-primario">Explorar capacitaciones</Link>
          </article>
          {usuario.role === 'CAPACITADOR' ? (
            <article className="tarjeta-cgb">
              <h2>Mis sesiones</h2>
              <p>Consulta únicamente las sesiones formativas a tu cargo y la lista de inscritos.</p>
              <Link href="/colaborador/mis-sesiones" className="boton-primario">Ver mis sesiones</Link>
            </article>
          ) : null}
          <article className="tarjeta-cgb">
            <h2>Mis datos y privacidad</h2>
            <p>Consulta o descarga en JSON tus datos personales y gestiona solicitudes ARCO.</p>
            <Link href="/colaborador/mis-datos" className="boton-secundario">Ver mis datos</Link>
          </article>
          <article className="tarjeta-cgb">
            <h2>Mi asistencia</h2>
            <p>Revisa tu registro privado de asistencia en las sesiones en las que estás inscrito.</p>
            <Link href="/colaborador/mi-asistencia" className="boton-secundario">Ver mi asistencia</Link>
          </article>
        </section>

        <MiOnboardingPanel />

        <section className="colaborador-unidades" aria-label="Unidades institucionales">
          <p className="kicker-cgb">Unidades institucionales</p>
          <UnidadesCgb />
        </section>
      </main>

      <PieCgb />
    </>
  );
}
