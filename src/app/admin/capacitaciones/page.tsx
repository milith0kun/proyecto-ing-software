import PanelCapacitaciones from './PanelCapacitaciones';
import { redirect } from 'next/navigation';
import { usuarioConAviso } from '@/lib/sesion';

export default async function PaginaCapacitaciones() {
  const usuario = await usuarioConAviso();
  if (usuario.role !== 'ADMINISTRADOR') redirect('/admin/colaboradores');
  return <PanelCapacitaciones />;
}
