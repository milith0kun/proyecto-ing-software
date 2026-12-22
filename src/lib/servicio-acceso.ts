// Capa de servicio de acceso interno (HU-025 / CGB-126): sin HTTP ni Prisma.
import { createHash, randomUUID } from 'node:crypto';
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
  MENSAJE_CREDENCIALES_INVALIDAS,
  normalizarCorreoIntento,
  resolverPoliticaIntentos,
  verificarBloqueoActivo,
  type PoliticaIntentosAcceso,
} from '@/lib/proteccion-acceso';
import {
  repositorioAccesoPrisma,
  type RegistroIntentoAcceso,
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

export function derivarClaveIntento(correoNormalizado: string, origenCliente: string): string {
  return createHash('sha256')
    .update(`${correoNormalizado}|${origenCliente}`)
    .digest('hex');
}

const MAX_REINTENTOS_CONCURRENCIA = 5;

async function registrarIntentoFallido(
  repositorio: RepositorioAcceso,
  clave: string,
  inicial: RegistroIntentoAcceso | null,
  ahora: Date,
  politica: PoliticaIntentosAcceso,
): Promise<void> {
  let actual = inicial;
  for (let intento = 0; intento < MAX_REINTENTOS_CONCURRENCIA; intento += 1) {
    if (intento > 0) {
      actual = await repositorio.buscarIntentoAcceso(clave);
    }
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
    );
    if (count === 1) return;
  }
}

export async function iniciarSesionInterna(
  entrada: { datos: unknown; origenCliente: string },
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
  const clave = derivarClaveIntento(correoNormalizado, entrada.origenCliente);
  const politica = resolverPoliticaIntentos(entorno);

  const intentoActual = await repositorio.buscarIntentoAcceso(clave);
  verificarBloqueoActivo(intentoActual, ahora);

  let usuario;
  try {
    usuario = await autenticar(entrada.datos, (correo) =>
      repositorio.buscarCuentaPorCorreo(correo),
    );
  } catch (error) {
    if (error instanceof Error && error.message === MENSAJE_CREDENCIALES_INVALIDAS) {
      await registrarIntentoFallido(repositorio, clave, intentoActual, ahora, politica);
      throw new ErrorCredencialesInvalidas();
    }
    throw error;
  }

  if (intentoActual) {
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
