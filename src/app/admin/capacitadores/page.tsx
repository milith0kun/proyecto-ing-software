import { redirect } from 'next/navigation';
import { usuarioConAviso } from '@/lib/sesion';
import PanelCapacitadores from './PanelCapacitadores';

export const dynamic = 'force-dynamic';

export default async function PaginaAdminCapacitadores() {
  const usuario = await usuarioConAviso();
  if (usuario.role !== 'ADMINISTRADOR') redirect('/colaborador');
  return <PanelCapacitadores />;
}
