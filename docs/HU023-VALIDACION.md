# HU-023 — Aceptar el aviso de privacidad (CGB-116)

Rama: `feature/CGB-116-aviso-privacidad`, con `main` hasta `b0755dc` integrado. La historia es una propuesta aún no aprobada por el Product Owner; su definición está en `docs/PROCESO_HU_ETICAS_LEGALES.md` (PR #27).

## Criterios y evidencia

| CA | Evidencia | Estado |
|---|---|---|
| CA-01 Acceso condicionado | `tests/aviso-privacidad.test.mjs` (403 en API); `usuarioConAviso()` en layouts y páginas privadas | API probada; redirección de páginas sin probar en navegador |
| CA-02 Contenido | prueba de versión, fecha y datos tratados | **Parcial:** titular, contacto y plazo pendientes (D4) |
| CA-03 Aceptar y nueva versión | pruebas de guardado, repetición y versión anterior | Probado con dobles de Prisma |
| CA-04 No aceptar | 401, 403 y 409 sin escribir; botón de cerrar sesión | Probado en API |
| CA-05 Catálogo y navegador | la API pública no envía `Set-Cookie`; el aviso explica «Recordar mi correo» | Scripts de terceros en el navegador: sin comprobar |

## Diseño

Página `aviso-privacidad` y `POST /api/aviso-privacidad` → `lib/aviso-privacidad.ts` (texto versionado y reglas, sin HTTP) → `lib/repositorio-aviso.ts` (colección `aceptaciones_aviso`).

La comprobación está en `lib/permisos.ts` (API) y en `usuarioConAviso()` (páginas y layouts). No está en `proxy.ts`. `/api/auth/sesion` y el cierre de sesión quedan libres para quien aún no aceptó.

## Verificación (22 de diciembre de 2026)

`npm test`, `npx tsc --noEmit`, `npm run lint` y `npm run build` sin errores sobre la rama con `main` integrado.

## Pendiente

- Decisión D4 y revisión legal del texto; sin ella la DoD no se cumple. Titular, contacto y plazo se configuran con `AVISO_TITULAR`, `AVISO_CONTACTO` y `AVISO_PLAZO_CONSERVACION`; al definirlos hay que subir la versión del aviso.
- `npx prisma db push` en Atlas (índice único de `aceptaciones_aviso`).
- Prueba en navegador con capturas; RNF-001, RNF-002, RNF-005, RNF-007 y RNF-008 sin medir.
- `/api/auth/activar` y `/activar-cuenta` quedan libres: aún no hay sesión. Si deben mostrar el aviso antes de activar, lo decide el Product Owner.

## Uso de IA

Claude Code redactó el diseño, el código, las pruebas y el borrador del aviso. Falta la revisión del autor.
