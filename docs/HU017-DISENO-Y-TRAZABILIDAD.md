# HU-017 / CGB-86 — Inscribir colaboradores en una sesión

## Arquitectura

- Vista: `src/app/admin/sesiones/PanelSesiones.tsx` permite seleccionar colaborador activo, inscribir, cancelar individualmente y ver inscritos.
- Controlador: `src/lib/controlador-inscripciones.ts` y las rutas bajo `src/app/api/sesiones/[id]/inscripciones` validan sesión y rol.
- Servicio: `src/lib/servicio-inscripciones.ts` aplica la operación sobre el repositorio atómico.
- Reglas reales: `src/lib/repositorio-inscripciones.ts` valida estados, duplica protección y reserva cupo dentro de la transacción Prisma.
- Repositorio: el mismo módulo usa Prisma y el modelo `InscripcionSesion`.

## Trazabilidad

| Tarea | Evidencia |
|---|---|
| CGB-87 RED | `tests/inscripcion-sesion-api.test.mjs` cubre las reglas del repositorio real |
| CGB-88 GREEN | Modelo, repositorio, servicio, rutas y `tests/inscripcion-sesion-api.test.mjs` |
| CGB-89 REFACTOR | Panel administrativo integrado en sesiones |
| CGB-90 VALIDACIÓN | Este documento y verificaciones reproducibles |

## Seguridad y privacidad

La lista solo se expone mediante `exigirAdministrador`, además del aviso de privacidad vigente. El servicio no recibe identidad ni permisos del cuerpo. El rol y usuario salen de la sesión persistida.

## Riesgos

- R07: permisos y acceso a datos personales. Mitigado por 401/403 y vista exclusiva de administrador.
- R09: persistencia en MongoDB Atlas. Requiere aplicar el esquema a un entorno autorizado y validar concurrencia real.
- R15/R16: datos personales y uso del progreso. Seguimiento pendiente según el PO.

## Correcciones posteriores a revisión

- El panel usa una selección independiente por `sesionId`; no comparte colaborador entre sesiones.
- Cancelar una sesión es transaccional: cambia el estado, cancela inscripciones activas y fija el contador en cero.
- Dar de baja a un colaborador cancela sus inscripciones activas y decrece los contadores de sus sesiones.
- Las reglas ejecutables están concentradas en `repositorio-inscripciones.ts` y el dominio duplicado fue eliminado.
