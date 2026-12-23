# HU-017 / CGB-86 — Validación

## Estado

Rama `feature/CGB-86-inscribir-colaboradores-sesion`, integrada con `origin/main`.

## Criterios

| Criterio | Evidencia | Estado |
|---|---|---|
| CA-01 Inscribir | Pruebas de dominio y API con colaborador activo | Comprobado |
| CA-02 Cupo atómico | Reserva persistida por actualización condicional dentro de transacción; prueba API simultánea | Implementado y probado |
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
- `npx tsx --test tests/inscripcion-sesion.test.mjs tests/inscripcion-sesion-api.test.mjs tests/sesiones-capacitacion.test.mjs`: 25 pruebas aprobadas.
- `npm test`: 253 pruebas aprobadas, 0 fallos.
- `npm run lint`: aprobado sin advertencias ni errores.
- `npx tsc --noEmit`: aprobado.
- `npm run build`: compilación y TypeScript aprobados.

## Pendientes

- Decisiones de privacidad R15/R16 pendientes de validación del PO.
- Revisión y aprobación independiente del PR.
- Integración en `main` y movimiento de Jira a Hecho después de revisión y aceptación.
