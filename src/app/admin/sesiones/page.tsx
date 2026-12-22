import { redirect } from 'next/navigation';
import { usuarioConAviso } from '@/lib/sesion';
import { repositorioCapacitadoresPrisma } from '@/lib/repositorio-capacitadores';
import { listarCapacitacionesProgramables, repositorioSesiones } from '@/lib/repositorio-sesiones-capacitacion';
import { listarCuentasParaCapacitador } from '@/lib/servicio-capacitadores';
import PanelSesiones, { type CapacitadorOpcion, type SesionVista } from './PanelSesiones';

export const dynamic = 'force-dynamic';

export default async function PaginaSesiones() {
  const usuario = await usuarioConAviso();
  if (usuario.role !== 'ADMINISTRADOR') redirect('/colaborador');
  const [capacitaciones, sesiones, { capacitadoresActivos }] = await Promise.all([
    listarCapacitacionesProgramables(),
    repositorioSesiones.listar(),
    listarCuentasParaCapacitador(repositorioCapacitadoresPrisma),
  ]);
  const capacitadores: CapacitadorOpcion[] = capacitadoresActivos.map(c => ({
    id: c.id,
    nombre: c.name || c.email,
    email: c.email,
  }));
  return (
    <PanelSesiones
      capacitaciones={capacitaciones}
      sesiones={JSON.parse(JSON.stringify(sesiones)) as SesionVista[]}
      capacitadores={capacitadores}
    />
  );
}
