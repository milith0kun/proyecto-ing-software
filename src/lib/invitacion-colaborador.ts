import { createHash, randomBytes, randomUUID } from 'node:crypto';

export function crearIdentificadorColaborador(): string {
  return randomUUID();
}

export function crearInvitacionColaborador(
  colaborador: { id: string; email: string; nombre: string },
  baseUrl: string,
) {
  const token = randomBytes(32).toString('base64url');
  const origen = baseUrl.trim().replace(/\/+$/, '');
  if (!origen) throw new Error('APP_URL debe estar configurada.');

  return {
    ...colaborador,
    token,
    tokenActivacion: token,
    tokenActivacionHash: createHash('sha256').update(token).digest('hex'),
    enlaceActivacion: `${origen}/activar-cuenta?token=${encodeURIComponent(token)}`,
    expiraEn: new Date(Date.now() + 1000 * 60 * 60 * 48),
  };
}
