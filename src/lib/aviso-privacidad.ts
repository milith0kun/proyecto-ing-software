// Aviso de privacidad (HU-023): texto versionado y aceptación. Sin HTTP.
// Quien trate un dato nuevo actualiza este texto en el mismo PR. La versión cambia sola y todos aceptan de nuevo.
import { createHash } from 'node:crypto';
import { obtenerPlazoConservacionDias, PLAZO_CONSERVACION_DIAS_POR_DEFECTO } from '@/lib/derechos-datos';
import { crearAceptacion, existeAceptacion } from '@/lib/repositorio-aviso';

const valorDe = (valor: string | undefined) => valor?.trim() || 'Pendiente de definir por CGB Academy.';

// Borrador: el texto, el titular, el contacto y el plazo los aprueba el Product Owner tras la revisión legal (D4).
export function construirAviso(entorno: Record<string, string | undefined> = process.env) {
  // El mismo plazo que habilita la anonimización (HU-024).
  const dias = obtenerPlazoConservacionDias(entorno);
  const plazo = dias === PLAZO_CONSERVACION_DIAS_POR_DEFECTO ? '12 meses' : `${dias} días`;
  const secciones = [
    { titulo: 'Datos que tratamos', texto: 'Tu nombre, correo, puesto, ruta de inducción, avance en las capacitaciones, intentos de microtest, inscripciones y asistencia a sesiones, las solicitudes que hagas sobre tus datos, el registro de tu baja si ocurre y las veces que aceptaste este aviso. Tu contraseña se guarda de forma que no se puede leer. Si falla un acceso, guardamos un código derivado de tu correo y origen, no los datos en sí.' },
    { titulo: 'Para qué', texto: 'Darte acceso, protegerlo, organizar y registrar tu inducción y capacitación, controlar tu asistencia y acreditar lo que completaste.' },
    { titulo: 'Quién accede', texto: 'Tú y los administradores de CGB Academy. Si estás inscrito en una sesión, su capacitador ve tu nombre, correo y asistencia. Los capacitadores solo ven los de sus sesiones.' },
    { titulo: 'Proveedores', texto: 'Los datos se guardan en MongoDB Atlas y las invitaciones por correo se envían con Resend.' },
    { titulo: 'Cuánto tiempo', texto: `Mientras dure tu vínculo con CGB Academy y ${plazo} más (plazo provisional). Después, un administrador puede anonimizar tu nombre y correo.` },
    { titulo: 'Tus derechos', texto: 'En «Mis datos» puedes ver y descargar tu información y pedir rectificación, cancelación u oposición (Ley N.º 29733).' },
    { titulo: 'Titular', texto: valorDe(entorno.AVISO_TITULAR) },
    { titulo: 'Contacto', texto: valorDe(entorno.AVISO_CONTACTO) },
    { titulo: 'En tu navegador', texto: 'Usamos una cookie de sesión. Si marcas «Recordar mi correo en este equipo», tu correo se guarda en el navegador; para borrarlo, desmarca la casilla al iniciar sesión o borra los datos del sitio.' },
  ];
  // La huella cubre también lo configurado por entorno: cambiarlo exige aceptar de nuevo.
  const huella = createHash('sha256').update(JSON.stringify(secciones)).digest('hex').slice(0, 8);
  return { version: `1.2-borrador-${huella}`, fecha: '22 de diciembre de 2026', secciones };
}

export const AVISO = construirAviso();

export function aceptoAvisoVigente(usuarioId: string) {
  return existeAceptacion(usuarioId, AVISO.version);
}

export function aceptarAviso(usuarioId: string) {
  return crearAceptacion(usuarioId, AVISO.version);
}
