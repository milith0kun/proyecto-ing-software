import { usuarioConAviso } from '@/lib/sesion';

export default async function LayoutColaborador({ children }: { children: React.ReactNode }) {
  await usuarioConAviso();
  return children;
}
