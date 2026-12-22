# HU-018 — Registrar capacitadores y asignarlos a sesiones (CGB-91)

- **Rama:** `feature/CGB-91-registrar-capacitadores` (integrada con `origin/main` `9a71edc`)
- **Issue en Jira:** [CGB-91](https://cgb-academy.atlassian.net/browse/CGB-91)
- **Subtareas TDD:** [CGB-92](https://cgb-academy.atlassian.net/browse/CGB-92) (`T1 RED`), [CGB-93](https://cgb-academy.atlassian.net/browse/CGB-93) (`T2 GREEN`), [CGB-94](https://cgb-academy.atlassian.net/browse/CGB-94) (`T3 REFACTOR`), [CGB-95](https://cgb-academy.atlassian.net/browse/CGB-95) (`T4 VALIDACIÓN`)
- **Responsable:** Alex Carpio (`164563`)
- **Decisión del PO:** `D2` confirmada por el Product Owner (*rol `CAPACITADOR` asignado a una cuenta activa, conservando `Mi Onboarding` y sumando `«Mis sesiones»`*).

---

## 1. Matriz de Criterios de Aceptación (`CA-01` a `CA-05`)

| Criterio | Escenario BDD verificado | Prueba automatizada | Estado |
|---|---|---|---|
| **CA-01: Asignar el rol** | El administrador asigna `CAPACITADOR` a una cuenta activa (`PATCH /api/capacitadores/[id]/rol`); la cuenta inicia sesión, conserva acceso a `Mi Onboarding` (`200`) y accede a `«Mis sesiones»` (`200`). Rechaza cuentas inactivas (`400`), inexistentes (`404`) o administradoras (`409`). | `tests/capacitadores.test.mjs` (`HU-018 CA-01`) | ✅ PASS |
| **CA-02: Asignar a una sesión** | En una sesión `PROGRAMADA`, asignar un capacitador actualiza el responsable (`200`) y lo muestra en `/admin/sesiones`; si tiene otra sesión `PROGRAMADA` solapada en horario `[inicio, fin)`, rechaza con `409` indicando `sesionConflicto`. | `tests/capacitadores.test.mjs` (`HU-018 CA-02`, `PRU-04`, `ARQ-14`) | ✅ PASS |
| **CA-03: Alcance** | `GET /api/colaborador/mis-sesiones` devuelve únicamente las sesiones asignadas al capacitador autenticado y sus inscritos con solo `nombre` y `correo`; consultar una sesión ajena o sin asignar en `GET /api/colaborador/mis-sesiones/[sesionId]` responde `403`. *(Límite conocido: en BD real la lista de inscritos se poblará al integrar `HU-017 / CGB-86`; la proyección y sanitización ya están probadas con dobles).* | `tests/capacitadores.test.mjs` (`HU-018 CA-03`) | ✅ PASS |
| **CA-04: Mínimo privilegio** | Un `CAPACITADOR` recibe `403` al entrar a `/admin` o `/admin/capacitaciones` (proxy) y al invocar rutas administrativas (`POST/PUT/publicar /api/capacitaciones`, `POST /api/sesiones`, `POST /api/colaboradores`, `GET/PATCH/PUT /api/capacitadores/**`). | `tests/capacitadores.test.mjs` (`HU-018 CA-04`) | ✅ PASS |
| **CA-05: Sin regresión** | Todas las pruebas existentes de `HU-001` (`tests/autenticacion.test.mjs`) siguen pasando; `ADMINISTRADOR` y `COLABORADOR` mantienen exactamente su comportamiento actual. | `tests/autenticacion.test.mjs` y `tests/capacitadores.test.mjs` (`HU-018 CA-05 y PRU-05`) | ✅ PASS |

---

## 2. Comprobación de Requisitos No Funcionales (RNF)

| ID RNF | Requisito No Funcional | Estado / Cómo se comprobó |
|---|---|---|
| **RNF-001** | Diseño responsivo | Reutilización de `admin-shell`, `tarjeta-cgb`, `tabla-admin--compact` y `colaborador-tarjetas`. Medición visual completa en móvil pendiente (responsable: Alex Carpio `164563`, fecha límite: `23/12/2026`). |
| **RNF-002** | Idioma español | Mensajes HTTP, etiquetas y estados en español revisados en código y pruebas. Revisión manual integral en navegador pendiente (responsable: Alex Carpio `164563`, fecha límite: `23/12/2026`). |
| **RNF-005** | Acceso por rol | Validado en `tests/capacitadores.test.mjs` (`401` sin sesión, `403` por rol o `Same-Origin`, `usuarioConAviso()` en páginas). |
| **RNF-007** | Minimización de datos | `sanitizarInscritosSesion` filtra estrictamente `{ nombre, email }` descartando cualquier otro atributo (`DNI`, hashes, etc.). |
| **RNF-008** | Accesibilidad | Controles con `<label>`, `<th scope="col">`, `role="alert"` y `role="status"`. Auditoría manual con lector/teclado pendiente (responsable: Alex Carpio `164563`, fecha límite: `23/12/2026`). |
| **RNF-010** | Integridad y conflicto de horario | Relación `onDelete: Restrict`, intersección exacta `[inicio, fin)` al milisegundo y control optimista (`updatedAt` → `409`). |

---

## 3. Verificación Técnica Real (22/12/2026)

1. `npx prisma generate` y `npx tsc --noEmit` → `0` errores.
2. `npm run lint` → `0` errores en los archivos de `HU-018`.
3. `npm test` → **230/230 pruebas pasando** (`222` en `main` + `8` de `HU-018`, `0` fallos).
4. `$env:AUTH_SECRET=""; npm run build` → compilación de producción exitosa (`EXIT 0`).
5. `npx prisma db push` → **no ejecutado** sobre MongoDB Atlas compartido sin autorización expresa del administrador de BD (`GC-10`; crea el índice `[capacitadorId, inicio]` en `sesiones_capacitacion`).
6. **Uso de IA (`GC-17`):** Se empleó Antigravity bajo supervisión del autor (Alex Carpio) para estructurar las 4 capas, conectar el módulo dueño `repositorio-sesiones-capacitacion.ts` tras `HU-016` y verificar casos límite y concurrencia.

---

## 4. Riesgos de esta HU (Anexo A.1 de `GUIA_DE_REVISION_PRUEBAS_CI_RIESGOS.md`)

| ID | Riesgo | P | I | Nivel | Qué hace esta HU | Riesgo residual y decisión |
|---|---|---|---|---|---|---|
| **R07** | Permisos mal aplicados al introducir el tercer rol `CAPACITADOR` (acceso indebido a `/admin` o a sesiones de otros capacitadores) | 3 | 4 | Alto (12) | Exige `ADMINISTRADOR` en `/admin` y APIs administrativas (`403` para `CAPACITADOR`), valida `sesion.capacitadorId === usuario.id` (`403` en sesiones ajenas) y conserva `HU-001` sin regresión. | Residual: bajo; cubierto por tabla de decisión `PRU-05`. Decisión del PO: **D2 confirmada**. |
| **R03** | Regresión en el núcleo de autenticación (`src/lib/autenticacion.ts`) compartido por todo el sistema | 2 | 5 | Alto (10) | Centraliza `ROLES_INTERNOS`, actualiza `destinoPorRol` y `puedeConsultarMiOnboarding`, manteniendo en verde todas las pruebas de `HU-001` y `HU-025`. | Residual: bajo. Decisión del PO: ninguna pendiente. |
| **R14** | Dependencia de inscripciones reales (`HU-017`) para mostrar inscritos persistidos en BD | 3 | 3 | Medio (9) | Desacopla la proyección `sanitizarInscritosSesion` (`nombre`, `correo`) del almacenamiento; cuando `HU-017` persista inscripciones, `repositorio-sesiones-capacitacion.ts` las incluye sin cambiar el dominio de `HU-018`. | Residual: hasta integrar `HU-017`, `inscritosActivos` en BD devuelve `[]`. Decisión del PO: **D1 registrada en CGB-81**. |
