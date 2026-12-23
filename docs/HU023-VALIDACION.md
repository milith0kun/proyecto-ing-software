# HU-023 — Aceptar el aviso de privacidad (CGB-116)

Integrada en `main` con el PR #33 (`c9bf825`, 22 de diciembre de 2026). La historia es una propuesta aún no aprobada por el Product Owner; su definición está en `docs/PROCESO_HU_ETICAS_LEGALES.md` (PR #27).

## Criterios y evidencia

| CA | Evidencia | Estado |
|---|---|---|
| CA-01 Acceso condicionado | `tests/aviso-privacidad.test.mjs` (403 en API); `tests/aviso-redirecciones.test.mjs` (redirecciones de `usuarioConAviso()`) | API y redirecciones probadas en pruebas y en navegador |
| CA-02 Contenido | prueba de versión, fecha y datos tratados | **Parcial:** titular, contacto y plazo se configuran en el despliegue (D4); falta la revisión legal |
| CA-03 Aceptar y nueva versión | pruebas de guardado, repetición y versión anterior | Probado con dobles de Prisma y en navegador contra Atlas |
| CA-04 No aceptar | 401, 403 y 409 sin escribir; botón de cerrar sesión | Probado en API y en navegador |
| CA-05 Catálogo y navegador | la API pública no envía `Set-Cookie`; el aviso explica «Recordar mi correo» | En el navegador: catálogo sin cookies y solo peticiones a `localhost` |

## Diseño

Página `aviso-privacidad` y `POST /api/aviso-privacidad` → `lib/aviso-privacidad.ts` (texto versionado y reglas, sin HTTP) → `lib/repositorio-aviso.ts` (colección `aceptaciones_aviso`).

La comprobación está en `lib/permisos.ts` (API) y en `usuarioConAviso()` (páginas y layouts). No está en `proxy.ts`. `/api/auth/sesion` y el cierre de sesión quedan libres para quien aún no aceptó.

## Verificación (22 de diciembre de 2026)

`npm test`, `npx tsc --noEmit`, `npm run lint` y `npm run build` sin errores sobre la rama con `main` integrado.

## Evidencia en navegador (22 de diciembre de 2026)

Brave sin ventana con perfil temporal, `next build` + `next start` en local contra MongoDB Atlas y las cuentas de prueba de `prisma/seed.mjs`. La aceptación creada para la prueba se borró al terminar.

| Qué muestra | Captura |
|---|---|
| Aviso a 1280 px | ![Aviso en escritorio](evidencias-hu023/01-aviso-escritorio.png) |
| Aviso a 360 px, sin desplazamiento horizontal | ![Aviso en móvil](evidencias-hu023/02-aviso-movil.png) |
| Panel tras aceptar | ![Panel del colaborador](evidencias-hu023/03-panel-tras-aceptar.png) |
| Aviso ya aceptado | ![Volver a mi panel](evidencias-hu023/04-aviso-ya-aceptado.png) |

`npx prisma db push` ejecutado en Atlas ese día: creó `aceptaciones_aviso` con su índice único y los índices únicos pendientes de `colaboradores` (`email`, `userId`).

## Actualización del aviso (revisión posterior a la fusión, 22 de diciembre de 2026)

Rama `feature/CGB-116-aviso-al-dia`, desde `main` (`8408de5`).

- El texto incluye inscripciones, solicitudes, bajas, el acceso del capacitador, los proveedores y «Mis datos». Asistencia no figura porque aún no existe: HU-019 debe añadirla.
- La versión incluye una huella del texto, así que cambiar el texto, titular, contacto o plazo exige aceptar de nuevo.
- El plazo se lee de `PLAZO_CONSERVACION_DIAS`, el mismo que usa HU-024. `AVISO_PLAZO_CONSERVACION` deja de existir.
- RNF-002: en la pantalla del aviso, `lang="es"` y todo el texto en español. RNF-008: usa la cabecera, tarjeta y botones CGB. Solo se revisó esta pantalla.
- `npm test` 267/267, `tsc`, lint y build sin errores.

| Qué muestra | Captura |
|---|---|
| Aviso actualizado a 1280 px | ![Aviso](evidencias-hu023/05-aviso-actualizado.png) |
| A 360 px, sin desplazamiento horizontal | ![Móvil](evidencias-hu023/06-aviso-actualizado-movil.png) |

## Pendiente

- Revisión legal del texto, a cargo del Product Owner; sin ella la DoD no se cumple.
- Configurar `AVISO_TITULAR` y `AVISO_CONTACTO` en el despliegue con los datos registrados en CGB-116 (el cargo de la persona responsable y el correo siguen sin confirmar). No se escriben en el repositorio, que es público. Plazo provisional: vínculo más 12 meses.
- De RNF-001 solo se comprobó el aviso a 360 px.
- Los `catch` del aviso y de permisos no registran el error (observación de la revisión).
- `/api/auth/activar` y `/activar-cuenta` quedan libres: aún no hay sesión. Si deben mostrar el aviso antes de activar, lo decide el Product Owner.

## Uso de IA

Claude Code redactó el diseño, el código, las pruebas y el borrador del aviso. Falta la revisión del autor.
