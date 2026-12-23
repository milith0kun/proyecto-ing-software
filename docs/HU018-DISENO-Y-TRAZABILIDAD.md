# HU-018 — Diseño, arquitectura, pruebas, CI, riesgos y trazabilidad (CGB-91)

Complementa `HU018-VALIDACION.md` integrando los documentos de Unidad II (Configuración, Requisitos, Diseño y Arquitectura en capas) y Unidad III (Pruebas de Software, Integración Continua y Gestión de Riesgos).

## 1. Requisitos, caso de uso e impacto AG-C01 (diapositiva 4)

Como Administrador, quiero asignar el rol Capacitador a una cuenta activa y designarla responsable de una sesión, para que cada sesión tenga un responsable que vea a sus inscritos y registre la asistencia.

- **3 C (Tarjeta + Conversación + Confirmación):**
  - **Tarjeta:** `CGB-91` en Jira (`Sprint 4: Inscripción, asistencia y derechos de datos`).
  - **Conversación (`REQ-02`, `REQ-12`):**
    - *Decisiones confirmadas por el PO:* **D2** registrada en `CGB-91` (*el capacitador usa cuenta activa con rol `CAPACITADOR`, conserva `Mi Onboarding`, suma `«Mis sesiones»` y recibe `403` en `/admin`*); **D1** registrada en `CGB-81` (`HU-016`: sesiones solo de ámbito `INTERNO`).
    - *Hipótesis frente a evidencia:* la hipótesis inicial de que `estado === 'PROGRAMADA'` bastaba para bloquear la revocación del rol se contrastó con la evidencia de que aún no existe un estado `REALIZADA`; por ello la regla verificada filtra `estado === 'PROGRAMADA' && fin > ahora` para no atrapar indefinidamente a quien dictó sesiones pasadas.
  - **Confirmación (`REQ-04`):** criterios `CA-01` a `CA-05` comprobados con pruebas automatizadas en `tests/capacitadores.test.mjs` (incluyendo concurrencia, sesiones ya terminadas y baja de cuenta) y recorrido E2E en `PR #41`.
- **Coordinación entre Historias de Usuario (`REQ-08`, `REQ-11`, `GC-22`):**
  - *Con `HU-001`:* `ROLES_INTERNOS` y `destinoPorRol` conservan intacto el acceso de `ADMINISTRADOR` y `COLABORADOR`.
  - *Con `HU-016` y `HU-017`:* valida solape `[inicio, fin)` al asignar y al reprogramar (`PUT /api/sesiones/[id]`), y lee inscritos activos reales (`InscripcionSesion`) en una sola consulta sin `N+1`.
  - *Con `HU-023` (Aviso de privacidad):* integrado en `main` (`9912094`, `PR #42`), donde la sección «Quién accede» informa expresamente al colaborador que, si está inscrito en una sesión, su capacitador asignado ve únicamente su nombre y correo.
  - *Con `HU-024` (Baja de colaborador):* al ejecutar `desactivarColaborador`, la transacción desactiva la cuenta (`activo: false`), degrada `role` a `'COLABORADOR'` únicamente si era `'CAPACITADOR'` (sin alterar otros roles como `ADMINISTRADOR`), revoca sus sesiones JWT y llama a `liberarSesionesFuturasDeCapacitador` para dejar en `null` las sesiones `PROGRAMADA` con `fin > desactivadoEn`.
- **Épica y medidas de éxito (`REQ-16`):** iniciativa de sesiones presenciales/virtuales con trazabilidad ética (`AG-C01.01` y `AG-C01.02`). **Medidas verificables:** (1) `0` dobles asignaciones solapadas ante peticiones simultáneas; (2) `1` consulta de base de datos al listar sesiones con inscritos (`0` consultas `N+1`); (3) `100 %` de respuestas de inscritos proyectadas exclusivamente a `{ nombre, email }`; (4) `100 %` de intentos de `CAPACITADOR` hacia `/admin` o sesiones ajenas rechazados con `403`.

### Caso de uso con flujos alternativos (`REQ-09`: `CU-018 Gestionar capacitadores y sus sesiones`)
- **Actores:** `ADMINISTRADOR` y `CAPACITADOR`.
- **Flujo principal:** (1) El administrador asigna el rol `CAPACITADOR` a una cuenta activa; (2) en una sesión `PROGRAMADA`, designa al capacitador dentro de una transacción que bloquea la cuenta del responsable, verifica ausencia de solape en `[inicio, fin)` y registra el cambio en `historial`; (3) el capacitador ingresa a «Mis sesiones» y visualiza sus sesiones ordenadas por `inicio` con `nombre` y `correo` de los inscritos activos.
- **Flujos alternativos:**
  - *A1 — Cuenta inactiva, inexistente o administradora:* rechaza con `400` / `404` / `409` sin escribir.
  - *A2 — Revocación de rol a `COLABORADOR`:* si el capacitador tiene alguna sesión `PROGRAMADA` aún no concluida (`fin > ahora`), rechaza con `409` indicando `sesionConflicto`; si solo tiene sesiones pasadas (`fin <= ahora`) o canceladas, permite revocar (`200`).
  - *A3 — Cruce de horario o doble asignación simultánea:* la cola por capacitador en servicio y la transacción `prisma.$transaction` (con bloqueo sobre `User` + lectura de sesiones `PROGRAMADA` + escritura condicional por `updatedAt`) aceptan solo la primera y rechazan la segunda con `409` y `sesionConflicto`.
  - *A4 — Acceso fuera de alcance:* si un `CAPACITADOR` consulta una sesión ajena o cualquier ruta `/admin`, responde `403`.
  - *A5 — Baja de cuenta (`HU-024`):* libera automáticamente sus sesiones `PROGRAMADA` futuras (`fin > desactivadoEn`) dejando traza `sistema-baja` en `historial`.

## 2. Arquitectura en 4 capas, decisiones y costo futuro (diapositivas 5 y 6)

| Capa | Módulo | Responsabilidad |
|---|---|---|
| Vista y cliente HTTP | `src/app/admin/capacitadores/*`, `src/app/admin/sesiones/*`, `src/app/colaborador/mis-sesiones/*`, `src/lib/capacitadores-cliente.ts` | Server Components que invocan servicios (`ARQ-02`) y paneles cliente dinámicos con alertas accesibles `role="status"` (`ARQ-12`) |
| Controlador HTTP | `src/app/api/capacitadores/**`, `src/app/api/colaborador/mis-sesiones/**`, `src/lib/controlador-capacitadores.ts` | Validación de rol/aviso/`Same-Origin`, registro de errores `503` sin PII (`ARQ-15`) y traducción HTTP (`200`, `400`, `401`, `403`, `404`, `409`, `503`) |
| Lógica de negocio y dominio | `src/lib/servicio-capacitadores.ts`, `src/lib/capacitadores.ts` | Reglas puras sin protocolo web ni Prisma (`ARQ-04`, `ARQ-05`), serialización concurrente por `capacitadorId`, revocación filtrada por `fin > ahora` y sanitización de inscritos |
| Acceso a datos | `src/lib/repositorio-capacitadores.ts`, `src/lib/repositorio-sesiones-capacitacion.ts` | `repositorio-sesiones-capacitacion.ts` es dueño único de `sesiones_capacitacion` (`ARQ-06`): resuelve sesiones + inscritos activos en 1 consulta (`include.inscripciones`, `DIS-11`), ejecuta `guardarCapacitadorDeSesion` en `prisma.$transaction` (`DIS-14`, `ARQ-14`) y expone `liberarSesionesFuturasDeCapacitador` para `HU-024` |

### Proceso de diseño, alternativas y costo futuro (`DIS-17`, `ARQ-10`, `ARQ-11`)
- **Alternativas para evitar solapes simultáneos (`DIS-17`, `ARQ-14`):** MongoDB no soporta restricciones de exclusión de rangos temporales como `EXCLUDE USING gist` en PostgreSQL. Se comparó (a) control optimista solo sobre la sesión destino (`updatedAt`, insuficiente cuando se asignan dos sesiones distintas `A` y `B` en paralelo) frente a (b) **serialización por `capacitadorId` en servicio + transacción incondicional `prisma.$transaction` con actualización de bloqueo sobre el documento único `User` del capacitador (`count === 0` rechaza con `400`), verificación de solape dentro de la transacción y mapeo de conflictos de escritura `P2034` a `409`**. Se eligió (b) porque garantiza consistencia tanto en proceso único como entre múltiples instancias contra MongoDB Atlas.
- **Costo futuro de ausencia del estado `REALIZADA` (`ARQ-10`):** mientras el modelo `SesionCapacitacion` solo tiene `PROGRAMADA | CANCELADA`, comparar `fin > ahora` evita bloquear de por vida la revocación del rol y limpia únicamente sesiones futuras en bajas (`HU-024`). Cuando el equipo incorpore el cierre explícito de sesión dictada, bastará centralizar la condición en `capacitadores.ts`.
- **Dependencia de proveedor y plan de recuperación (`ARQ-11`):** ante indisponibilidad de MongoDB Atlas, el controlador captura el fallo, registra el evento `[capacitadores]` sin PII y responde `503` controlado; la recuperación se apoya en el clúster replicado gestionado de Atlas y respaldos periódicos (`mongodump` / snapshots de Atlas).

## 3. Pruebas de software e Integración Continua (diapositivas 7 y 8)

- **Valores límite y concurrencia (`PRU-04`, `PRU-10`, `DIS-14`):**
  - Sesiones contiguas (`finA === inicioB` permitido) frente a `1 ms` de cruce (`409`).
  - Frontera exacta de revocación por fecha: `ahora = fin - 1 ms` bloquea con `409`; `ahora = fin` permite revocar a `COLABORADOR` (`200`).
  - Sonda concurrente (`Promise.allSettled`) de dos asignaciones simultáneas a sesiones solapadas con latencia asíncrona: exactamente `1` aceptada y `1` rechazada con `409` (`1` sola sesión asignada), más verificación de `prisma.$transaction`.
  - Comprobación de `0` consultas `N+1` a `inscripcionSesion.findMany` al listar múltiples sesiones con inscritos.
- **Alcance honesto (`PRU-25`):** las pruebas de `tests/capacitadores.test.mjs` verifican determinísticamente dominio, servicio, controlador y contratos transaccionales sin red (`PRU-20`); la medición visual `RNF-001/002/008` y recorrido E2E real contra Atlas se entregan en `PR #41` (`CGB-95`), y la cláusula informativa del aviso de privacidad ya se encuentra integrada en `main` (`9912094`, `PR #42`).

## 4. Gestión de Riesgos (diapositiva 8 — `8. Gestión de riesgos.pdf`)

| ID | Categoría (4 P) y Previsibilidad | Riesgo (causa → efecto) | P × I (Nivel) | Estrategias (Prevención / Minimización / Contingencia) | Medida verificable (umbral) | Responsable y Fecha |
|---|---|---|---|---|---|---|
| **R07** | Producto (Técnico) · Predecible | Permisos mal aplicados permiten a un capacitador ver sesiones ajenas o entrar a `/admin` | 3 × 5 (**Alto — 15**) | **Prevención:** guardias `exigirAdministrador` y validación `sesion.capacitadorId === usuario.id`. **Minimización:** `403` sin filtrar cuerpo. **Contingencia:** revocar rol o sesiones JWT activas del usuario. | `100 %` de rutas admin y sesiones ajenas responden `403` en `CA-03` y `CA-04`. | Alex Carpio (`164563`) · `22/12/2026` |
| **R15** | Producto / Negocio (Ético-Legal) · Conocido | Exposición excesiva de datos personales de inscritos o falta de aviso conforme a Ley N.º 29733 | 3 × 5 (**Alto — 15**) | **Prevención:** `sanitizarInscritosSesion` proyecta solo `{ nombre, email }`, `exigirCapacitador` exige aviso vigente y `main` (`9912094`) informa este acceso en «Quién accede». **Minimización:** sin DNI, hash ni progreso en la API. **Contingencia:** subir versión del aviso forzando re-aceptación. | `0` campos distintos de `nombre` y `email` en respuestas de `Mis sesiones`. | Alex Carpio (`164563`) y Héctor Barazorda · `22/12/2026` |
| **R21** *(concurrencia)* | Producto (Técnico) · Predecible | Dos asignaciones simultáneas dejan al mismo capacitador en dos sesiones solapadas o una baja deja sesiones futuras asignadas a cuenta inactiva | 3 × 4 (**Alto — 12**) | **Prevención:** cola por `capacitadorId` + `prisma.$transaction` bloqueando `User` y validando solape antes de escribir; liberación automática de sesiones futuras en baja (`HU-024`) y revocación filtrada por `fin > ahora`. **Minimización:** respuesta `409` con `sesionConflicto`. **Contingencia:** reasignar responsable desde `/admin/sesiones`. | En sonda concurrente de 2 sesiones solapadas: `1` éxito y `1` rechazo `409` (`<= 1` sesión solapada activa). | Alex Carpio (`164563`) · `22/12/2026` |
| **R09** | Producto (Infraestructura) · Predecible | Caída de MongoDB Atlas, consultas `N+1` lentas o falta de índice compuesto | 3 × 5 (**Alto — 15**) | **Prevención:** índice `(capacitadorId, inicio)` aplicado en Atlas y consulta única con `include.inscripciones` (`0` `N+1`). **Minimización:** `503` controlado + log `[capacitadores]`. **Contingencia:** conmutación automática del clúster Atlas / restauración de snapshot. | `1` consulta `findMany` para `N` sesiones y `503` verificado con evento registrado. | Alex Carpio (`164563`) · `22/12/2026` |
| **R03** | Persona / Proyecto · Conocido | Conocimiento concentrado en un solo integrante sobre reglas de sesiones, bajas y roles | 3 × 4 (**Alto — 12**) | **Prevención:** diseño en 4 capas documentado, pruebas legibles por criterio y revisión cruzada en GitHub. **Minimización:** contratos explícitos entre `HU-016`, `017`, `018`, `023` y `024`. **Contingencia:** traspaso guiado con `HU018-DISENO-Y-TRAZABILIDAD.md`. | `100 %` de criterios `CA-01..05` trazados a pruebas ejecutables en `< 5 s`. | Alex Carpio (`164563`) · `22/12/2026` |
| **R14** *(ocurrido y cerrado)* | Proyecto · Conocido | Dependencia de `HU-016` y `HU-017` cerca del cierre del semestre retrasaba inscritos reales y `HU-019` | 4 × 4 (**Alto — 16**) | **Prevención:** desacoplar interfaz `RepositorioCapacitadores`. **Minimización:** integrar `PR #36` apenas entró `HU-016`. **Contingencia:** validar E2E (`PR #41`) tras fusionarse `HU-017` (`8408de5`). | **Cerrado el 22/12/2026:** `HU-016`, `017` y `018` integradas en `main` con `271/271` pruebas en verde. | Alex Carpio (`164563`) · `22/12/2026` |

- **Supervisión y lecciones aprendidas (`RIE-12`, `RIE-14`, `RIE-15`):**
  1. *Lecciones aplicadas:* el control optimista sobre un documento hijo (`SesionCapacitacion.updatedAt`) no impide por sí solo invariantes sobre el conjunto de hijos de un padre (`capacitadorId`); para proteger invariantes de conjunto en MongoDB debe bloquearse el documento padre (`User`) dentro de `prisma.$transaction` y serializar en servicio. Asimismo, toda regla de bloqueo sobre estados sin cierre explícito (`PROGRAMADA`) debe acotarse temporalmente (`fin > ahora`).
  2. *Supervisión continua:* monitoreo de errores `[capacitadores]` en logs de Dokploy y verificación en CI en cada PR que toque sesiones, inscripciones, privacidad o asistencia (`responsable: Alex Carpio / Edmil Saire, 23/12/2026`).

## 5. Trazabilidad de configuración (diapositiva 3)

| Subtarea Jira | Fase | Ítems de configuración |
|---|---|---|
| `CGB-92` (`T1 RED`) | Pruebas BDD iniciales (`PR #36`) y sondas de solape concurrente, fecha, `N+1` y baja (`b622ce7`) | `tests/capacitadores.test.mjs` |
| `CGB-93` (`T2 GREEN`) | Rol, 4 capas, transacción atómica de solape, revocación por `fin > ahora`, liberación en baja y observabilidad | `src/lib/capacitadores.ts`, `src/lib/servicio-capacitadores.ts`, `src/lib/repositorio-sesiones-capacitacion.ts`, `src/lib/repositorio-derechos-datos.ts`, `src/lib/controlador-capacitadores.ts` |
| `CGB-94` (`T3 REFACTOR`) | Eliminación de consulta `N+1` mediante `include.inscripciones` y separación de cliente HTTP | `src/lib/repositorio-sesiones-capacitacion.ts`, `src/lib/capacitadores-cliente.ts` |
| `CGB-95` (`T4 VALIDACIÓN`) | Evidencias E2E en Atlas (`PR #41`) y matriz completa de diseño, casos de uso y riesgos | `docs/HU018-DISENO-Y-TRAZABILIDAD.md`, `docs/HU018-VALIDACION.md` (`PR #41`) |
