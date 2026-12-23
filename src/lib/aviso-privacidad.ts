// Aviso de privacidad (HU-023): texto versionado y aceptación. Sin HTTP.
// Al cambiar el texto, subir `version`: todos deben aceptar de nuevo.
import { crearAceptacion, existeAceptacion } from '@/lib/repositorio-aviso';

// Valores de la decisión D4: sin configurar se muestran como pendientes. Al definirlos, subir `version`.
const valorDe = (valor: string | undefined, porDefecto = 'Pendiente de definir por CGB Academy.') => valor?.trim() || porDefecto;

// Borrador: titular, contacto, plazos y revisión legal dependen de la decisión D4 del Product Owner.
export const AVISO = {
  version: '1.2-borrador',
  fecha: '22 de diciembre de 2026',
  secciones: [
    { titulo: 'Datos que tratamos', texto: 'Tu nombre, correo, puesto, avance en las capacitaciones, intentos de microtest, inscripciones y asistencia a sesiones.' },
    { titulo: 'Para qué', texto: 'Darte acceso, registrar tu inducción y capacitación, controlar tu asistencia y acreditar lo que completaste.' },
    { titulo: 'Quién accede', texto: 'Tú, los administradores de CGB Academy y los capacitadores asignados a tus sesiones (solo para la nómina y asistencia de sus sesiones).' },
    { titulo: 'Cuánto tiempo', texto: valorDe(process.env.AVISO_PLAZO_CONSERVACION, 'Mientras dure tu vínculo con CGB Academy y 12 meses más (plazo provisional).') },
    { titulo: 'Tus derechos', texto: 'Puedes pedir acceso, rectificación, cancelación u oposición (Ley N.º 29733). Por ahora, solicítalo a tu administrador.' },
    { titulo: 'Titular', texto: valorDe(process.env.AVISO_TITULAR) },
    { titulo: 'Contacto', texto: valorDe(process.env.AVISO_CONTACTO) },
    { titulo: 'En tu navegador', texto: 'Usamos una cookie de sesión. Si marcas «Recordar mi correo en este equipo», tu correo se guarda en el navegador; para borrarlo, desmarca la casilla al iniciar sesión o borra los datos del sitio.' },
  ],
};

export function aceptoAvisoVigente(usuarioId: string) {
  return existeAceptacion(usuarioId, AVISO.version);
}

export function aceptarAviso(usuarioId: string) {
  return crearAceptacion(usuarioId, AVISO.version);
}
