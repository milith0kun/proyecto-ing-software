import { redirect } from 'next/navigation';
import { usuarioConAviso } from '@/lib/sesion';
import { listarCapacitacionesProgramables, repositorioSesiones } from '@/lib/repositorio-sesiones-capacitacion';
import PanelSesiones, { type SesionVista } from './PanelSesiones';

export const dynamic = 'force-dynamic';

export default async function PaginaSesiones() {
  const usuario = await usuarioConAviso();
  if (usuario.role !== 'ADMINISTRADOR') redirect('/colaborador');
  const [capacitaciones, sesiones] = await Promise.all([listarCapacitacionesProgramables(), repositorioSesiones.listar()]);
  return <PanelSesiones capacitaciones={capacitaciones} sesiones={JSON.parse(JSON.stringify(sesiones)) as SesionVista[]} />;
}
