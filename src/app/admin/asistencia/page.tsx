import Link from 'next/link';
import { CabeceraAdminCgb } from '@/components/institucional/CabeceraAdminCgb';
import { PieCgb } from '@/components/institucional/PieCgb';
import { PanelResumenAsistenciaAdmin } from './PanelResumenAsistenciaAdmin';

export default function PaginaAdminAsistencia() {
  return (
    <>
      <CabeceraAdminCgb>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link href="/admin/sesiones" className="boton-secundario">
            Sesiones
          </Link>
          <Link href="/admin/capacitaciones" className="boton-secundario">
            Capacitaciones
          </Link>
        </div>
      </CabeceraAdminCgb>

      <main className="colaborador-main">
        <PanelResumenAsistenciaAdmin />
      </main>

      <PieCgb />
    </>
  );
}
