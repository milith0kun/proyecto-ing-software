import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AVISO, aceptoAvisoVigente } from '@/lib/aviso-privacidad';
import { destinoPorRol } from '@/lib/autenticacion';
import { sesionActual } from '@/lib/sesion';
import { CerrarSesion } from '@/components/cerrar-sesion';
import { MarcaCgb } from '@/components/institucional/MarcaCgb';
import { AceptarAviso } from './AceptarAviso';

export default async function PaginaAvisoPrivacidad() {
  const usuario = await sesionActual().catch(() => null);
  if (!usuario) redirect('/login');
  const aceptado = await aceptoAvisoVigente(usuario.id);

  return (
    <>
      <header className="admin-header">
        <div className="admin-header__inner">
          <MarcaCgb />
          <CerrarSesion />
        </div>
      </header>
      <main className="colaborador-main">
        <article className="tarjeta-cgb aviso-privacidad" aria-labelledby="titulo-aviso">
          <p className="kicker-cgb">Versión {AVISO.version} · {AVISO.fecha}</p>
          <h1 id="titulo-aviso">Aviso de privacidad</h1>
          {AVISO.secciones.map(seccion => (
            <section key={seccion.titulo}>
              <h2>{seccion.titulo}</h2>
              <p>{seccion.texto}</p>
            </section>
          ))}
          {aceptado
            ? <Link href={destinoPorRol(usuario.role)} className="boton-primario">Volver a mi panel</Link>
            : <><p>Si no aceptas, puedes cerrar sesión; tu aceptación no se registrará. Para ejercer tus derechos sobre los datos que ya tenemos, escribe al contacto de este aviso.</p><AceptarAviso version={AVISO.version} /></>}
        </article>
      </main>
    </>
  );
}
