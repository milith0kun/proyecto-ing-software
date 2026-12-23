import Link from 'next/link';
import { usuarioConAviso } from '@/lib/sesion';
import { CerrarSesion } from '@/components/cerrar-sesion';
import { MarcaCgb } from '@/components/institucional/MarcaCgb';
import { PieCgb } from '@/components/institucional/PieCgb';
import { PanelMiAsistencia } from './PanelMiAsistencia';

export default async function PaginaMiAsistencia() {
  await usuarioConAviso();

  return (
    <>
      <header className="admin-header">
        <div className="admin-header__inner" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <MarcaCgb />
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link href="/colaborador" className="boton-secundario">
              Volver a mi espacio
            </Link>
            <CerrarSesion />
          </div>
        </div>
      </header>

      <main className="colaborador-main">
        <PanelMiAsistencia />
      </main>

      <PieCgb />
    </>
  );
}
