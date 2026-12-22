# HU-018 — Registrar capacitadores y asignarlos a sesiones (CGB-91)

- **Rama:** `feature/CGB-91-registrar-capacitadores` (integrada con `origin/main` `90c47af`)
- **Issue en Jira:** [CGB-91](https://cgb-academy.atlassian.net/browse/CGB-91)
- **Subtareas TDD:** [CGB-92](https://cgb-academy.atlassian.net/browse/CGB-92) (`T1 RED`), [CGB-93](https://cgb-academy.atlassian.net/browse/CGB-93) (`T2 GREEN`), [CGB-94](https://cgb-academy.atlassian.net/browse/CGB-94) (`T3 REFACTOR`), [CGB-95](https://cgb-academy.atlassian.net/browse/CGB-95) (`T4 VALIDACIÓN`)
- **Responsable:** Alex Carpio (`164563`)
- **Decisión del PO:** `D2` registrada en Jira `CGB-91` (*rol `CAPACITADOR` asignado a una cuenta activa, conservando `Mi Onboarding` y sumando `«Mis sesiones»`*). `D1` registrada en `CGB-81` (`HU-016`).

---

## 1. Matriz de Criterios de Aceptación (`CA-01` a `CA-05`)

| Criterio | Escenario BDD verificado | Prueba automatizada | Estado |
|---|---|---|---|
| **CA-01: Asignar el rol** | El administrador asigna `CAPACITADOR` a una cuenta activa (`PATCH /api/capacitadores/[id]/rol`); la cuenta inicia sesión, conserva acceso a `Mi Onboarding` (`200`) y accede a `«Mis sesiones»` (`200`). Permite revocar a `COLABORADOR` si no tiene sesiones `PROGRAMADA` (`200`) y bloquea la revocación con `409` si tiene sesiones `PROGRAMADA` activas. Rechaza roles inválidos (`400`), cuentas inactivas (`400`), inexistentes (`404`) o administradoras (`409`). | `tests/capacitadores.test.mjs` (`HU-018 CA-01`) | ✅ PASS |
| **CA-02: Asignar a una sesión** | En una sesión `PROGRAMADA`, asignar un capacitador activo actualiza el responsable (`200`), lo registra en `historial` y lo muestra en `/admin/sesiones`; si tiene otra sesión `PROGRAMADA` solapada en `[inicio, fin)` (tanto al asignar como al reprogramar en `PUT /api/sesiones/[id]`), rechaza con `409` indicando la sesión y horario en conflicto. No escribe si el mismo capacitador ya estaba asignado. | `tests/capacitadores.test.mjs` (`HU-018 CA-02`, `PRU-04`, `ARQ-14`) | ✅ PASS |
| **CA-03: Alcance** | `GET /api/colaborador/mis-sesiones` devuelve únicamente las sesiones asignadas al capacitador autenticado ordenadas por `inicio` ascendente y sus inscritos con solo `nombre` y `correo`; consultar una sesión ajena o sin asignar en `GET /api/colaborador/mis-sesiones/[sesionId]` responde `403` (`404` si no existe). *(Límite conocido: en BD real la colección de inscripciones llega con `HU-017 / CGB-86`; la proyección y sanitización ya están probadas con dobles).* | `tests/capacitadores.test.mjs` (`HU-018 CA-03`) | ✅ PASS |
| **CA-04: Mínimo privilegio** | Un `CAPACITADOR` recibe `403` al entrar a `/admin` o `/admin/capacitaciones` (proxy) y al invocar rutas administrativas (`POST/PUT/publicar /api/capacitaciones`, `POST/PUT/cancelar /api/sesiones`, `POST /api/colaboradores`, `GET /api/reportes/metres`, `GET/PATCH/PUT /api/capacitadores/**`). | `tests/capacitadores.test.mjs` (`HU-018 CA-04`) | ✅ PASS |
| **CA-05: Sin regresión** | Todas las pruebas existentes de `HU-001` (`tests/autenticacion.test.mjs`) siguen pasando; `ADMINISTRADOR` y `COLABORADOR` mantienen exactamente su comportamiento actual. | `tests/autenticacion.test.mjs` y `tests/capacitadores.test.mjs` (`HU-018 CA-05 y PRU-05`) | ✅ PASS |

---

## 2. Comprobación de Requisitos No Funcionales (RNF)

| ID RNF | Requisito No Funcional | Estado / Cómo se comprobó |
|---|---|---|
| **RNF-001** | Diseño responsivo | Reutilización de `admin-shell`, `tarjeta-cgb`, `tabla-admin--compact` y `colaborador-tarjetas`. Medición visual completa en móvil pendiente (responsable: Alex Carpio `164563`, fecha límite: `23/12/2026`). |
| **RNF-002** | Idioma español | Mensajes HTTP, etiquetas y estados en español verificados en código y pruebas. Revisión manual integral en navegador pendiente (responsable: Alex Carpio `164563`, fecha límite: `23/12/2026`). |
| **RNF-005** | Acceso por rol | Validado en `tests/capacitadores.test.mjs` (`401` sin sesión, `403` por rol, aviso de privacidad no aceptado o `Same-Origin`, `usuarioConAviso()` en páginas). |
| **RNF-007** | Minimización de datos | `sanitizarInscritosSesion` proyecta únicamente `{ nombre, email }` descartando cualquier otro atributo (`DNI`, hashes, etc.). |
| **RNF-008** | Accesibilidad | Controles con `<label>`, `<th scope="col">`, `role="alert"` y `role="status"`. Auditoría manual con teclado/lector pendiente (responsable: Alex Carpio `164563`, fecha límite: `23/12/2026`). |
| **RNF-010** | Integridad y conflicto de horario | Relación `onDelete: Restrict`, intersección `[inicio, fin)` al milisegundo al asignar y al reprogramar, bloqueo `409` al revocar rol con sesiones `PROGRAMADA`, registro en `historial` y control optimista (`updatedAt` → `409`). |

---

## 3. Verificación Técnica Real (22/12/2026)

1. `npx prisma generate` y `npx tsc --noEmit` → `0` errores.
2. `npm run lint` → `0` errores y `0` advertencias.
3. `npm test` → **248/248 pruebas pasando** (`238` en `main` + `10` de `HU-018`, `0` fallos).
4. `$env:AUTH_SECRET=""; npm run build` → compilación de producción exitosa (`EXIT 0`).
5. **Comprobaciones pendientes (`GC-10`, `PRU-09`):** `npx prisma db push` sobre MongoDB Atlas compartido (creación del índice `[capacitadorId, inicio]` en `sesiones_capacitacion`) requiere autorización expresa del administrador de BD, y el recorrido E2E manual en navegador contra Atlas queda pendiente tras dicho `db push` (responsable: Alex Carpio `164563`, fecha límite: `23/12/2026`).
6. **Uso de IA (`GC-17`):** Se empleó Antigravity bajo supervisión del autor (Alex Carpio) para estructurar las 4 capas, auditar defectos sembrados y verificar casos límite y concurrencia.

---

## 4. Riesgos de esta HU (Anexo A de `GUIA_DE_REVISION_PRUEBAS_CI_RIESGOS.md`)

| ID | Riesgo (Anexo A) | P | I | Nivel | Qué hace esta HU | Riesgo residual y decisión |
|---|---|---|---|---|---|---|
| **R07** | Acceso indebido a contenido o datos de otra área u organización por permisos mal aplicados | 3 | 5 | Alto (15) | Exige `ADMINISTRADOR` en `/admin` y APIs administrativas (`403` para `CAPACITADOR`), valida `sesion.capacitadorId === usuario.id` (`403` en sesiones ajenas) y mantiene `HU-001` sin regresión (`tests/capacitadores.test.mjs`). | Residual: bajo; cubierto por tabla de decisión `PRU-05`. Decisión del PO: **D2 registrada en CGB-91**. |
| **R15** | Tratamiento de datos personales (nombre, correo, progreso) sin consentimiento claro, contra la Ley 29733 | 3 | 5 | Alto (15) | Exige aviso de privacidad vigente aceptado (`usuarioConAviso()` / `exigirCapacitador`) y limita los datos de inscritos visibles al capacitador estrictamente a `nombre` y `correo` (`sanitizarInscritosSesion`). | Residual: bajo; cuando `HU-017` persista inscritos pasará por el mismo filtro. Decisión del PO: ninguna pendiente. |
| **R09** | Caída o límite del plan de MongoDB Atlas, o cambios de esquema sin migración (`db push`) | 3 | 5 | Alto (15) | Añade `capacitadorId` opcional (`onDelete: Restrict`) e índice `@@index([capacitadorId, inicio])` sin ejecutar `db push` no autorizado. | Residual: requiere `npx prisma db push` autorizado antes de la demo. Decisión del PO: coordinar `db push` con administrador de Atlas. |
| **R03** | Dependencia de pocas personas con conocimiento exclusivo de un módulo | 3 | 4 | Alto (12) | Documenta el diseño en 4 capas y la extensión del módulo dueño `repositorio-sesiones-capacitacion.ts` en `docs/HU018-DISENO-Y-TRAZABILIDAD.md` y `docs/ARQUITECTURA.md`. | Residual: bajo. Decisión del PO: ninguna pendiente. |
| **R14** | Cierre del semestre: el alcance supera lo posible antes de la entrega final | 4 | 4 | Alto (16) | Desacopla la proyección de inscritos de la persistencia pendiente de `HU-017` (`[]` en BD hasta `CGB-86`), entregando el flujo completo de rol y asignación de sesiones listo para `HU-019`. | Residual: integrar `HU-017` para poblar inscritos en BD. Decisión del PO: **D1 registrada en CGB-81**. |
