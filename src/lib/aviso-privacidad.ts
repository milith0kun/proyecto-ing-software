// Aviso de privacidad (HU-023): texto versionado y aceptación. Sin HTTP.
// Al cambiar el texto, subir `version`: todos deben aceptar de nuevo.
import { crearAceptacion, existeAceptacion } from '@/lib/repositorio-aviso';

// Valores de la decisión D4: sin configurar se muestran como pendientes. Al definirlos, subir `version`.
const pendiente = (valor: string | undefined) => valor?.trim() || 'Pendiente de definir por CGB Academy.';

// Borrador: titular, contacto, plazos y revisión legal dependen de la decisión D4 del Product Owner.
export const AVISO = {
  version: '1.0-borrador',
  fecha: '22 de diciembre de 2026',
  secciones: [
    { titulo: 'Datos que tratamos', texto: 'Tu nombre, correo, puesto, avance en las capacitaciones y tus intentos de microtest.' },
    { titulo: 'Para qué', texto: 'Darte acceso, registrar tu inducción y capacitación y acreditar lo que completaste.' },
    { titulo: 'Quién accede', texto: 'Tú y los administradores de CGB Academy.' },
    { titulo: 'Cuánto tiempo', texto: pendiente(process.env.AVISO_PLAZO_CONSERVACION) },
    { titulo: 'Tus derechos', texto: 'Puedes pedir acceso, rectificación, cancelación u oposición (Ley N.º 29733). Por ahora, solicítalo a tu administrador.' },
    { titulo: 'Titular', texto: pendiente(process.env.AVISO_TITULAR) },
    { titulo: 'Contacto', texto: pendiente(process.env.AVISO_CONTACTO) },
    { titulo: 'En tu navegador', texto: 'Usamos una cookie de sesión. Si marcas «Recordar mi correo en este equipo», tu correo se guarda en el navegador; para borrarlo, desmarca la casilla al iniciar sesión o borra los datos del sitio.' },
  ],
};

export function aceptoAvisoVigente(usuarioId: string) {
  return existeAceptacion(usuarioId, AVISO.version);
}

export function aceptarAviso(usuarioId: string) {
  return crearAceptacion(usuarioId, AVISO.version);
}
