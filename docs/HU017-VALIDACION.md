# HU-017 / CGB-86 — Validación

## Estado

Rama `feature/CGB-86-inscribir-colaboradores-sesion`, integrada con `origin/main`.

## Criterios

| Criterio | Evidencia | Estado |
|---|---|---|
| CA-01 Inscribir | Pruebas de dominio y API con colaborador activo | Comprobado |
| CA-02 Cupo atómico | Cupo lleno y una plaza libre probados; concurrencia real pendiente | Comprobado en simulación |
| CA-03 Sin duplicados | Activa rechazada; cancelada reactivada como el mismo registro | Comprobado |
| CA-04 Cancelar | Cancelación conserva ID, fecha y quién canceló | Comprobado |
| CA-05 Estados | Sesión cancelada/iniciada y colaborador inactivo/inexistente rechazados | Comprobado |
| CA-06 Privacidad | 401 anónimo, 403 colaborador y datos mínimos para administrador | Comprobado |

## RNF

- RNF-001: controles responsive en el panel de sesiones.
- RNF-002: textos en español.
- RNF-005: sesión y rol administrador en rutas de inscripciones.
- RNF-007: lista limitada a nombre y correo.
- RNF-008: reutiliza componentes CGB existentes.
- RNF-010: índice único `(sesionId, colaboradorId)` y estados históricos.

## Evidencia técnica ejecutada

- `npx prisma generate`
- `npx tsx --test tests/inscripcion-sesion.test.mjs tests/inscripcion-sesion-api.test.mjs tests/sesiones-capacitacion.test.mjs`: 24 pruebas aprobadas.
- `npm test`: 252 pruebas aprobadas, 0 fallos.
- `npm run lint`: aprobado sin advertencias ni errores.
- `npx tsc --noEmit`: aprobado.
- `npm run build`: compilación y TypeScript aprobados.

## Pendientes

- Prueba concurrente real con MongoDB Atlas.
- Aplicación autorizada de `InscripcionSesion` mediante `prisma db push` o migración del equipo.
- Recorrido manual y revisión móvil/accesible.
- Decisiones de privacidad R15/R16 y revisión por otra persona.
