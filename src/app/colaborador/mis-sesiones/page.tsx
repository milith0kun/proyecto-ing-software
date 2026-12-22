import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CerrarSesion } from '@/components/cerrar-sesion';
import { MarcaCgb } from '@/components/institucional/MarcaCgb';
import { PieCgb } from '@/components/institucional/PieCgb';
import { sesionActual } from '@/lib/sesion';
import MisSesionesPanel from './MisSesionesPanel';

export default async function PaginaMisSesiones() {
  let usuario = null;
  try {
    usuario = await sesionActual();
  } catch {
    usuario = null;
  }
  if (!usuario) redirect('/login');
  if (usuario.role !== 'CAPACITADOR') redirect('/colaborador');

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
        <section className="colaborador-hero" aria-labelledby="titulo-mis-sesiones">
          <p className="kicker-cgb">CGB Academy · Espacio del capacitador</p>
          <h1 id="titulo-mis-sesiones">Mis sesiones — {nombre}</h1>
          <p className="colaborador-hero__texto">
            Aquí visualizas únicamente las sesiones programadas que se te asignaron como responsable
            y los datos mínimos de sus inscritos (nombre y correo).
          </p>
          <div>
            <Link href="/colaborador" className="boton-secundario">
              Volver a Mi Onboarding
            </Link>
          </div>
        </section>

        <MisSesionesPanel />
      </main>

      <PieCgb />
    </>
  );
}
