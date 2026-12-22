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

## Pendiente

- `npx prisma db push` en Atlas y prueba en navegador con capturas.
- RNF-001, RNF-002, RNF-005, RNF-008, RNF-009 y RNF-010 sin medir en navegador.
- El aviso a inscritos es de HU-021.

## Uso de IA

Claude Code redactó el diseño, el código y las pruebas. Falta la revisión del autor.
