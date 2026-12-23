# HU-016 — Programar una sesión de capacitación (CGB-81)

Rama: `feature/CGB-81-programar-sesion`, desde `main` (`0b95d4c`). Reasignada a Héctor Barazorda el 22/12/2026. D1 (alcance) y D6 (solo capacitaciones internas) registradas en CGB-81.

## Criterios y evidencia (`tests/sesiones-capacitacion.test.mjs`)

| CA | Evidencia | Estado |
|---|---|---|
| CA-01 Crear | estado PROGRAMADA, horas de America/Lima, listado por fecha, solo publicada e interna | Probado con dobles de Prisma |
| CA-02 Validación | 400 con el campo y sin crear; límites de cupo y hora | Probado |
| CA-03 Editar | historial con el valor anterior; cupo contra inscritos | Probado; las inscripciones llegan con HU-017, hoy se cuentan 0 |
| CA-04 Cancelar | motivo obligatorio, conserva datos; no hay borrado | Probado |
| CA-05 Permisos | 401, 403 y origen ajeno en las cuatro operaciones | Probado |

## Diseño

`/admin/sesiones` y `/api/sesiones` → `lib/controlador-sesiones.ts` → `lib/sesiones-capacitacion.ts` (reglas y casos de uso, sin HTTP ni Prisma) → `lib/repositorio-sesiones-capacitacion.ts`. Modelo `SesionCapacitacion` (colección `sesiones_capacitacion`), distinto de `Sesion`, que es la de inicio de sesión.

## Evidencia en navegador (22 de diciembre de 2026)

`next build` + `next start` en local contra MongoDB Atlas, con la cuenta de administrador de pruebas y un navegador temporal. La sesión `[DEMO HU-016]` se borró al terminar. `npx prisma db push` creó `sesiones_capacitacion` y su índice por `inicio`.

| Qué muestra | Captura |
|---|---|
| Errores por campo | ![Validación](evidencias-hu016/01-validacion.png) |
| Sesión programada | ![Programada](evidencias-hu016/02-programada.png) |
| 360 px | ![Móvil](evidencias-hu016/03-movil.png) |
| Editada y cancelada | ![Cancelada](evidencias-hu016/04-cancelada.png) |

## Pendiente

- RNF-002, RNF-008 y RNF-009 sin medir. De RNF-001 solo se comprobó que a 360 px no hay desplazamiento horizontal.
- El aviso a inscritos es de HU-021.

## Uso de IA

Claude Code redactó el diseño, el código y las pruebas. Falta la revisión del autor.

## Verificación y correcciones del 23/12/2026

Aplicación compilada y levantada en local contra una base temporal de Atlas con datos ficticios (no la base real). No es una comprobación en producción.

- Una sesión ya iniciada o realizada se podía cancelar y reprogramar. Ahora la API responde 409 y la pantalla oculta «Editar» y «Cancelar sesión»; regresión en `tests/sesiones-capacitacion.test.mjs`.
- Recorrido en Edge: programar, editar y cancelar desde la pantalla.
