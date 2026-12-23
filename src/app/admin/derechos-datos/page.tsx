import Link from 'next/link';
import { CabeceraAdminCgb } from '@/components/institucional/CabeceraAdminCgb';
import { PieCgb } from '@/components/institucional/PieCgb';
import { PanelAdminDerechosDatos } from './PanelAdminDerechosDatos';

export default function PaginaAdminDerechosDatos() {
  return (
    <>
      <CabeceraAdminCgb>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link href="/admin/colaboradores" className="boton-secundario">
            Colaboradores
          </Link>
          <Link href="/admin/capacitaciones" className="boton-secundario">
            Capacitaciones
          </Link>
        </div>
      </CabeceraAdminCgb>

      <main className="colaborador-main">
        <PanelAdminDerechosDatos />
      </main>

      <PieCgb />
    </>
  );
}
