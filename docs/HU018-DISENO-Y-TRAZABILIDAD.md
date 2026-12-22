# HU-018 — Diseño, arquitectura, pruebas, CI, riesgos y trazabilidad (CGB-91)

Complementa `HU018-VALIDACION.md` integrando los documentos de Unidad II (Requisitos, Diseño y Arquitectura en capas) y Unidad III (Pruebas de Software, Integración Continua y Gestión de Riesgos).

## 1. Requisitos e impacto AG-C01

Como Administrador, quiero asignar el rol Capacitador a una cuenta activa y designarla responsable de una sesión, para que cada sesión tenga un responsable que vea a sus inscritos y registre la asistencia.

- **3 C (Tarjeta + Conversación + Confirmación):**
  - **Tarjeta:** `CGB-91` en Jira (`Sprint 4: Inscripción, asistencia y derechos de datos`).
  - **Conversación:** decisión **D2 registrada en el ticket Jira `CGB-91`** (*el capacitador va con cuenta: rol `CAPACITADOR` asignado a una cuenta activa, conservando `Mi Onboarding` y acceso exclusivo a `«Mis sesiones»`, sin acceso a `/admin`*). Decisión **D1** registrada en `CGB-81` (`HU-016`).
  - **Confirmación:** criterios `CA-01` a `CA-05` verificados con pruebas automatizadas en `tests/capacitadores.test.mjs`.
- **Impacto AG-C01.02 y AG-C01.01:** aplica el principio de mínimo privilegio (`403` en rutas de administración y en sesiones no asignadas), minimiza datos personales de inscritos exponiendo únicamente `nombre` y `correo` (`RNF-007`), e impide cruces de horario en sesiones `PROGRAMADA` tanto al asignar como al reprogramar (`RNF-010`).

## 2. Arquitectura en 4 capas estrictas ($n \to n-1$) y propiedad de datos (`ARQ §2`, `ARQ §5`)

| Capa | Módulo | Responsabilidad |
|---|---|---|
| Vista y cliente HTTP | `src/app/admin/capacitadores/*`, `src/app/admin/sesiones/*`, `src/app/colaborador/mis-sesiones/*`, `src/lib/capacitadores-cliente.ts` | Páginas Server Component con `usuarioConAviso()` que invocan únicamente servicios (`ARQ-02`), componentes cliente que usan `capacitadores-cliente.ts` y selector de responsable en sesiones |
| Controlador HTTP | `src/app/api/capacitadores/**`, `src/app/api/colaborador/mis-sesiones/**`, `src/lib/controlador-capacitadores.ts` | Rutas delgadas, validación de rol/aviso/`Same-Origin` y traducción HTTP (`200`, `400`, `401`, `403`, `404`, `409`, `503`) |
| Lógica de negocio | `src/lib/servicio-capacitadores.ts`, `src/lib/sesiones-capacitacion.ts` | Orquesta asignación/revocación de rol `CAPACITADOR` (evitando escritura sin cambios y bloqueando con `409` revocar si tiene sesiones `PROGRAMADA`), designación en sesión, bloqueo `409` al reprogramar sesiones con capacitador en conflicto y consulta de `Mis sesiones` (`0` imports de HTTP o Prisma) |
| Dominio puro | `src/lib/capacitadores.ts`, `src/lib/autenticacion.ts` (`ROLES_INTERNOS`, `destinoPorRol`, `puedeConsultarMiOnboarding`) | Reglas puras de asignación/revocación de rol, intersección semiabierta de horarios `[inicio, fin)`, aislamiento por capacitador y sanitización de inscritos (`0` imports de framework/BD) |
| Acceso a datos | `src/lib/repositorio-capacitadores.ts`, `src/lib/repositorio-sesiones-capacitacion.ts`, `prisma/schema.prisma` (`SesionCapacitacion.capacitadorId`) | `repositorio-capacitadores.ts` actualiza `User.role` y delega lecturas/escrituras de `sesiones_capacitacion` a su módulo dueño `repositorio-sesiones-capacitacion.ts` con control optimista (`updatedAt` → `409`), registro en `historial` y `onDelete: Restrict` |

## 3. Pruebas de software (`PRU-02`, `PRU-04`, `PRU-05`, `PRU-06`)

- **Valores límite (`PRU-04`):** sesiones contiguas al milisegundo (`finA === inicioB` → permitido, `false`) frente a intersección de `1 ms` (`finA - 1 ms` → conflicto `409` con `sesionConflicto`), reasignación sobre la misma sesión sin escritura innecesaria, sesiones `CANCELADA` que no bloquean horario y reprogramación de sesión (`PUT /api/sesiones/[id]`) que detecta solapamiento del capacitador ya asignado (`409`).
- **Tablas de decisión (`PRU-05`):** matriz `(rol: sin sesión / COLABORADOR / CAPACITADOR / ADMINISTRADOR) × (Mi Onboarding / Mis sesiones / Sesión ajena / /admin y APIs administrativas)`.
- **Concurrencia y errores (`ARQ-14`):** `guardarCapacitadorDeSesion` verifica `updatedAt` en `updateMany` (`count === 0` → `409`), y errores inesperados del repositorio responden `503`.

## 4. Trazabilidad de configuración

| Subtarea Jira | Fase | Ítems de configuración |
|---|---|---|
| `CGB-92` (`T1 RED`) | Pruebas BDD iniciales | `tests/capacitadores.test.mjs` |
| `CGB-93` (`T2 GREEN`) | Implementación de rol, capas, API y vistas | `prisma/schema.prisma`, `src/lib/autenticacion.ts`, `src/proxy.ts`, `src/lib/permisos.ts`, `src/app/api/colaborador/mi-onboarding/route.ts`, `src/lib/capacitadores.ts`, `src/lib/servicio-capacitadores.ts`, `src/lib/repositorio-capacitadores.ts`, `src/lib/repositorio-sesiones-capacitacion.ts`, `src/lib/controlador-capacitadores.ts`, `src/lib/capacitadores-cliente.ts`, `src/app/api/capacitadores/**`, `src/app/api/colaborador/mis-sesiones/**`, `src/app/colaborador/**`, `src/app/admin/capacitadores/**`, `src/app/admin/sesiones/**`, `src/app/admin/capacitaciones/PanelCapacitaciones.tsx` |
| `CGB-94` (`T3 REFACTOR`) | Extracción de cliente HTTP, no-ops y cierre de huecos de solape/revocación | `src/lib/capacitadores-cliente.ts`, `src/lib/sesiones-capacitacion.ts`, `src/lib/servicio-capacitadores.ts`, `src/app/admin/sesiones/page.tsx` |
| `CGB-95` (`T4 VALIDACIÓN`) | Documentación, matriz Anexo A y pruebas contra mutación | `tests/capacitadores.test.mjs`, `docs/ARQUITECTURA.md`, `docs/HU018-DISENO-Y-TRAZABILIDAD.md`, `docs/HU018-VALIDACION.md` |
