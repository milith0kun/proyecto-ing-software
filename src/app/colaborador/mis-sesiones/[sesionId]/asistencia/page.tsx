import Link from 'next/link';
import { redirect } from 'next/navigation';
import { usuarioConAviso } from '@/lib/sesion';
import { CerrarSesion } from '@/components/cerrar-sesion';
import { MarcaCgb } from '@/components/institucional/MarcaCgb';
import { PieCgb } from '@/components/institucional/PieCgb';
import { PanelAsistenciaCapacitador } from './PanelAsistenciaCapacitador';

export default async function PaginaAsistenciaSesion({
  params,
}: {
  params: Promise<{ sesionId: string }>;
}) {
  const usuario = await usuarioConAviso();
  if (usuario.role !== 'CAPACITADOR') {
    redirect('/colaborador');
  }
  const { sesionId } = await params;

  return (
    <>
      <header className="admin-header">
        <div className="admin-header__inner" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <MarcaCgb />
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link href="/colaborador/mis-sesiones" className="boton-secundario">
              Mis sesiones
            </Link>
            <CerrarSesion />
          </div>
        </div>
      </header>

      <main className="colaborador-main">
        <PanelAsistenciaCapacitador sesionId={sesionId} />
      </main>

      <PieCgb />
    </>
  );
}
