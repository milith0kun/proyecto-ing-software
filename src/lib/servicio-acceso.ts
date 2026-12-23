// Capa de servicio de acceso interno (HU-025 / CGB-126): sin HTTP ni Prisma.
import { createHmac, randomUUID } from 'node:crypto';
import {
  autenticar,
  crearToken,
  destinoPorRol,
  DURACION_SESION,
  obtenerSecretoAuth,
  verificarToken,
} from '@/lib/autenticacion';
import {
  calcularSiguienteFallo,
  ErrorDemasiadosIntentos,
  MENSAJE_CREDENCIALES_INVALIDAS,
  normalizarCorreoIntento,
  resolverPoliticaIntentos,
  verificarBloqueoActivo,
  type PoliticaIntentosAcceso,
} from '@/lib/proteccion-acceso';
import {
  repositorioAccesoPrisma,
  type RepositorioAcceso,
} from '@/lib/repositorio-acceso';

export class ErrorCredencialesInvalidas extends Error {
  readonly status = 401;
  constructor() {
    super(MENSAJE_CREDENCIALES_INVALIDAS);
    this.name = 'ErrorCredencialesInvalidas';
  }
}

export interface DependenciasServicioAcceso {
  repositorio?: RepositorioAcceso;
  entorno?: Record<string, string | undefined>;
  ahora?: () => Date;
  generarId?: () => string;
}

export function derivarClaveIntento(
  correoNormalizado: string,
  origenCliente: string | null,
  secreto: string = obtenerSecretoAuth(),
): string {
  const alcance =
    origenCliente && origenCliente.trim() ? `ip:${origenCliente.trim()}` : 'correo';
  return createHmac('sha256', secreto)
    .update(`${correoNormalizado}|${alcance}`)
    .digest('hex');
}

const MAX_REINTENTOS_CONCURRENCIA = 128;

// Reserva atómicamente una ranura en la ventana antes de consultar cuentas o verificar bcrypt.
// Así una ráfaga concurrente de 40 peticiones solo verifica las primeras N contraseñas y rechaza el resto con 429.
async function reservarIntentoAcceso(
  repositorio: RepositorioAcceso,
  clave: string,
  ahora: Date,
  politica: PoliticaIntentosAcceso,
): Promise<void> {
  for (let intento = 0; intento < MAX_REINTENTOS_CONCURRENCIA; intento += 1) {
    const actual = await repositorio.buscarIntentoAcceso(clave);
    verificarBloqueoActivo(actual, ahora);

    const siguiente = calcularSiguienteFallo(actual, ahora, politica);
    if (!actual) {
      try {
        await repositorio.crearIntentoAcceso({ clave, ...siguiente });
        return;
      } catch (error) {
        if ((error as { code?: string })?.code === 'P2002') continue;
        throw error;
      }
    }

    const { count } = await repositorio.actualizarIntentoAccesoSiNoCambio(
      clave,
      actual.updatedAt,
      siguiente,
      actual,
    );
    if (count === 1) return;
  }

  throw new ErrorDemasiadosIntentos(Math.ceil(politica.ventanaMs / 1000));
}

export async function iniciarSesionInterna(
  entrada: { datos: unknown; origenCliente: string | null },
  dependencias: DependenciasServicioAcceso = {},
): Promise<{ token: string; destino: string }> {
  const repositorio = dependencias.repositorio ?? repositorioAccesoPrisma;
  const entorno = dependencias.entorno ?? process.env;
  const ahora = (dependencias.ahora ?? (() => new Date()))();
  const generarId = dependencias.generarId ?? randomUUID;

  // Exigir secreto válido antes de consultar cuentas o ejecutar bcrypt.
  const secreto = obtenerSecretoAuth(entorno);

  const correoCrudo =
    entrada.datos && typeof entrada.datos === 'object'
      ? (entrada.datos as Record<string, unknown>).correo
      : '';
  const correoNormalizado = normalizarCorreoIntento(correoCrudo);
  const politica = resolverPoliticaIntentos(entorno);

  // Decisión D5: con IP verificada (TRUST_PROXY=true o socket) aísla por correo + IP (CA-03);
  // sin IP verificada mantiene activo el límite CA-02 por correo sin inventar un origen falso compartido.
  const origenVerificado = entrada.origenCliente?.trim() || null;
  const clave = correoNormalizado
    ? derivarClaveIntento(correoNormalizado, origenVerificado, secreto)
    : null;

  if (clave) {
    await reservarIntentoAcceso(repositorio, clave, ahora, politica);
  }

  let usuario;
  try {
    usuario = await autenticar(entrada.datos, (correo) =>
      repositorio.buscarCuentaPorCorreo(correo),
    );
  } catch (error) {
    if (error instanceof Error && error.message === MENSAJE_CREDENCIALES_INVALIDAS) {
      throw new ErrorCredencialesInvalidas();
    }
    throw error;
  }

  if (clave) {
    await repositorio.reiniciarIntentoAcceso(clave);
  }

  const identificador = generarId();
  const token = await crearToken(usuario, identificador, secreto);
  await repositorio.crearSesion({
    id: identificador,
    usuarioId: usuario.id,
    expiraEn: new Date(ahora.getTime() + DURACION_SESION * 1000),
  });

  return { token, destino: destinoPorRol(usuario.role) };
}

export async function cerrarSesionInterna(
  tokenCookie: string | undefined,
  dependencias: DependenciasServicioAcceso = {},
): Promise<void> {
  const repositorio = dependencias.repositorio ?? repositorioAccesoPrisma;
  const entorno = dependencias.entorno ?? process.env;
  const secreto = obtenerSecretoAuth(entorno);
  const contenido = await verificarToken(tokenCookie, secreto);
  if (contenido) {
    await repositorio.eliminarSesion(contenido.sid, contenido.sub);
  }
}
