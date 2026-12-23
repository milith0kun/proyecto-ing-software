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

## Correcciones posteriores a revisión

- Cada sesión mantiene su propia selección de colaborador en el panel.
- Las sesiones iniciadas deshabilitan la inscripción.
- Cancelar una sesión cancela todas sus inscripciones activas y reinicia el contador.
- Dar de baja a un colaborador cancela sus inscripciones activas y libera los contadores afectados.
- Se eliminó el dominio de inscripción duplicado y quedaron las reglas reales cubiertas por API/transacción.
- El controlador registra errores internos inesperados sin exponerlos al cliente.

## Evidencia técnica ejecutada

- `npx prisma generate`
- `npx tsx --test tests/inscripcion-sesion-api.test.mjs tests/sesiones-capacitacion.test.mjs`: pruebas específicas relacionadas aprobadas.
- `npm test`: 275 pruebas aprobadas, 0 fallos.
- `npm run lint`: aprobado sin advertencias ni errores.
- `npx tsc --noEmit`: aprobado.
- `npm run build`: compilación y TypeScript aprobados.
- Pruebas específicas: inscripción, cancelación de sesión y baja de colaborador aprobadas.
- Se conserva la comprobación completa de suite, lint, tipos y build mediante CI.

## Pendientes

- Decisiones de privacidad R15/R16 pendientes de validación del PO.
- Revisión y aprobación independiente del PR.
- Integración en `main` y movimiento de Jira a Hecho después de revisión y aceptación.
- Guardar la salida real de concurrencia en Atlas y capturas del recorrido.
- D1, R15 y R16 requieren decisión del PO.

## Verificación y correcciones del 23/12/2026

Aplicación compilada y levantada en local contra una base temporal de Atlas con datos ficticios (no la base real). No es una comprobación en producción.

- La baja de un colaborador cancela solo sus inscripciones de sesiones por empezar y libera esos cupos; las de sesiones pasadas se conservan. Regresión en `tests/derechos-datos.test.mjs`.
- Concurrencia en Atlas: cinco rondas de dos solicitudes simultáneas por la última plaza; en todas se aceptó una sola.
