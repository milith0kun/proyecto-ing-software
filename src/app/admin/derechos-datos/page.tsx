import Link from 'next/link';
import { redirect } from 'next/navigation';
import { usuarioConAviso } from '@/lib/sesion';
import { CabeceraAdminCgb } from '@/components/institucional/CabeceraAdminCgb';
import { CerrarSesion } from '@/components/cerrar-sesion';
import { PieCgb } from '@/components/institucional/PieCgb';
import { PanelAdminDerechosDatos } from './PanelAdminDerechosDatos';

export default async function PaginaAdminDerechosDatos() {
  const usuario = await usuarioConAviso();
  if (usuario.role !== 'ADMINISTRADOR') {
    redirect('/colaborador');
  }

  return (
    <>
      <CabeceraAdminCgb>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/admin/colaboradores" className="boton-secundario">
            Colaboradores
          </Link>
          <Link href="/admin/capacitaciones" className="boton-secundario">
            Capacitaciones
          </Link>
          <CerrarSesion />
        </div>
      </CabeceraAdminCgb>

      <main className="colaborador-main">
        <PanelAdminDerechosDatos />
      </main>

      <PieCgb />
    </>
  );
}
