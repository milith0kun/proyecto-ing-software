# HU-018 — Registrar capacitadores y asignarlos a sesiones (CGB-91)

- **Rama:** `docs/CGB-95-evidencias-hu018` (sobre `origin/main` `8408de5`, tras integrar `HU-018` `d7c396a` y `HU-017` `8408de5`)
- **Issue en Jira:** [CGB-91](https://cgb-academy.atlassian.net/browse/CGB-91)
- **Subtareas TDD:** [CGB-92](https://cgb-academy.atlassian.net/browse/CGB-92) (`T1 RED`), [CGB-93](https://cgb-academy.atlassian.net/browse/CGB-93) (`T2 GREEN`), [CGB-94](https://cgb-academy.atlassian.net/browse/CGB-94) (`T3 REFACTOR`), [CGB-95](https://cgb-academy.atlassian.net/browse/CGB-95) (`T4 VALIDACIÓN`)
- **Responsable:** Alex Carpio (`164563`)
- **Decisión del PO:** `D2` registrada en Jira `CGB-91` (*rol `CAPACITADOR` asignado a una cuenta activa, conservando `Mi Onboarding` y sumando `«Mis sesiones»`*). `D1` registrada en `CGB-81` (`HU-016`).

---

## 1. Matriz de Criterios de Aceptación (`CA-01` a `CA-05`)

| Criterio | Escenario BDD verificado | Prueba automatizada y E2E | Estado |
|---|---|---|---|
| **CA-01: Asignar el rol** | El administrador asigna `CAPACITADOR` a una cuenta activa (`PATCH /api/capacitadores/[id]/rol`); la cuenta inicia sesión, conserva acceso a `Mi Onboarding` (`200`) y accede a `«Mis sesiones»` (`200`). Permite revocar a `COLABORADOR` si no tiene sesiones `PROGRAMADA` (`200`) y bloquea la revocación con `409` si tiene sesiones `PROGRAMADA` activas. | `tests/capacitadores.test.mjs` (`HU-018 CA-01`) + captura `01` en Atlas | ✅ PASS |
| **CA-02: Asignar a una sesión** | En una sesión `PROGRAMADA`, asignar un capacitador activo actualiza el responsable (`200`), lo registra en `historial` y lo muestra en `/admin/sesiones`; si tiene otra sesión `PROGRAMADA` solapada en `[inicio, fin)` (al asignar o al reprogramar en `PUT /api/sesiones/[id]`), rechaza con `409` indicando la sesión y horario en conflicto. | `tests/capacitadores.test.mjs` (`HU-018 CA-02`, `PRU-04`, `ARQ-14`) + captura `02` en Atlas | ✅ PASS |
| **CA-03: Alcance** | `GET /api/colaborador/mis-sesiones` devuelve únicamente las sesiones asignadas al capacitador autenticado ordenadas por `inicio` ascendente y sus inscritos reales de `InscripcionSesion` (`HU-017`) proyectados solo con `nombre` y `correo`; consultar una sesión ajena o sin asignar responde `403`. | `tests/capacitadores.test.mjs` (`HU-018 CA-03`) + capturas `03` y `04` en Atlas | ✅ PASS |
| **CA-04: Mínimo privilegio** | Un `CAPACITADOR` recibe `403` al entrar a `/admin` o `/admin/capacitaciones` (proxy) y al invocar rutas administrativas (`POST/PUT/publicar /api/capacitaciones`, `POST/PUT/cancelar /api/sesiones`, `POST /api/colaboradores`, `GET /api/reportes/metres`, `GET/PATCH/PUT /api/capacitadores/**`). | `tests/capacitadores.test.mjs` (`HU-018 CA-04`) + verificación `fetch('/admin') → 403` en `next start` | ✅ PASS |
| **CA-05: Sin regresión** | Todas las pruebas existentes de `HU-001` (`tests/autenticacion.test.mjs`) siguen pasando; `ADMINISTRADOR` y `COLABORADOR` mantienen exactamente su comportamiento actual. | `tests/autenticacion.test.mjs` y `tests/capacitadores.test.mjs` (`HU-018 CA-05 y PRU-05`) | ✅ PASS |

---

## 2. Medición Manual y Automatizada de Requisitos No Funcionales (RNF)

| ID RNF | Requisito No Funcional | Resultado medido (22/12/2026 — Alex Carpio `164563`) |
|---|---|---|
| **RNF-001** | Diseño responsivo | **Medido en navegador sobre `next start` (`1280×800 px` y móvil `360×800 px`):** `document.documentElement.scrollWidth <= window.innerWidth` (`sinScrollHorizontal: true`), `0` solapamiento entre marca `CGB Academy` y botón `Cerrar sesión` (`solapaHeader: false`), y tablas de cuentas/inscritos con espaciado y `break-all sm:break-normal` sin truncar ni pegar columnas (capturas `01` a `04`). |
| **RNF-002** | Idioma español | **Medido en navegador y pruebas:** encabezados, etiquetas de formulario, botones, estados (`Activa`, `PROGRAMADA`) y textos de alertas HTTP (`409`, `403`) en español. Las fechas de tarjetas y tablas se formatean en `es-PE` (`America/Lima`); en la alerta `409` por cruce de horario (captura `02`) el rango técnico entre paréntesis se interpola aún en ISO UTC (`toISOString()`, `2099-09-15T14:00:00.000Z` para `09:00` Lima) — **mejora pendiente:** formatear dicho rango también en `America/Lima` (`responsable: Alex Carpio 164563, fecha: 23/12/2026`). |
| **RNF-005** | Acceso por rol | **Medido en pruebas y en `next start`:** con sesión real de `CAPACITADOR`, `GET /admin` → `403`, `GET /api/colaborador/mis-sesiones/<sesionAjena>` → `403`, `GET /api/colaborador/mi-onboarding` → `200`, y `0` violaciones de `Content-Security-Policy` en consola. |
| **RNF-007** | Minimización de datos | **Medido en pruebas y en Atlas (`HU-017` integrada):** la tabla de inscritos en `/colaborador/mis-sesiones` expone únicamente `Nombre` y `Correo` (`sanitizarInscritosSesion`). |
| **RNF-008** | Accesibilidad | **Medido en árbol de accesibilidad Playwright y capturas:** controles asociados a `<label>`, encabezados `<th scope="col">`, y anuncios vivos `role="status"` respaldados visualmente tanto en éxito (`Se asignó el rol Capacitador...`, captura `01`) como en rechazo `409` por cruce de horario (`El capacitador ya tiene asignada la sesión en conflicto...`, captura `02`). *(Nota visual: en `/admin/*` se observa la barra superior `Administración CGB` de `src/app/admin/layout.tsx` con un único botón `Cerrar sesión`, seguida de `CabeceraAdminCgb` con la navegación de módulo, patrón común heredado por todas las vistas administrativas).* |
| **RNF-010** | Integridad y conflicto de horario | Relación `onDelete: Restrict`, índice `sesiones_capacitacion_capacitadorId_inicio_idx` aplicado en Atlas (`db push`), intersección `[inicio, fin)` al milisegundo y control optimista (`updatedAt` → `409`). |

---

## 3. Evidencia E2E en Navegador contra MongoDB Atlas (`PRU-09`, 22/12/2026)

Se compiló y levantó la aplicación de producción (`npm run build` + `npx next start -p 3118`) conectada a MongoDB Atlas (con `HU-017` `8408de5` ya integrada):
1. Se crearon registros temporales aislados con prefijo `[DEMO HU-018]` (`demo.admin.hu018@cgb.latam`, `demo.capacitador.hu018@cgb.latam`, `demo.inscrito.hu018@cgb.latam`, capacitación interna publicada, 2 sesiones `PROGRAMADA` solapadas el `2099-09-15` de `09:00–11:00` y `10:00–12:00` Lima, y 1 inscripción `ACTIVA` en `InscripcionSesion`).
2. Se recorrió el flujo completo en Chromium (`Playwright`): inicio de sesión en `/login` → asignación del rol `CAPACITADOR` en `/admin/capacitadores` → asignación a la primera sesión y verificación del bloqueo `409` en la segunda sesión solapada en `/admin/sesiones` → cierre de sesión e ingreso como `CAPACITADOR` → verificación de `/colaborador` (`Rol: Capacitador`, tarjeta `Mis sesiones` y `Mi Onboarding` `200`) → consulta de `/colaborador/mis-sesiones` con la inscrita activa real en escritorio (`1280×800`) y móvil (`360×800`), más comprobación en vivo de `403` en `/admin` y en la sesión no asignada.
3. Al finalizar se eliminaron todos los registros `[DEMO HU-018]` en Atlas (`1` inscripción, `2` sesiones, `1` capacitación, `4` aceptaciones de aviso, `2` sesiones JWT, `2` colaboradores y `3` usuarios eliminados → `0` residuos en la base compartida).

| Evidencia verificada | Captura real (`next start` + Atlas) |
|---|---|
| **CA-01 / RNF-002 / RNF-008:** Asignación del rol `CAPACITADOR` en `/admin/capacitadores` con anuncio accesible `role="status"` y separación legible de columnas | ![Asignar rol capacitador](evidencias-hu018/01-admin-asignar-rol-capacitador.png) |
| **CA-02 / RNF-008 / RNF-010:** Sesión 1 mostrando `Responsable: [DEMO HU-018] Ing. Marco Salas` e inscrita activa, y alerta `role="status"` del rechazo `409` al intentar asignarlo a la Sesión 2 solapada *(rango horario mostrado en ISO UTC `toISOString()`, mejora a `America/Lima` anotada en `RNF-002`)* | ![Conflicto de horario 409](evidencias-hu018/02-conflicto-horario-409-alerta.png) |
| **CA-03 / RNF-007 (`1280×800 px`):** Vista `/colaborador/mis-sesiones` del capacitador mostrando únicamente su sesión asignada y los datos mínimos (`Nombre` y `Correo`) de la inscrita real (`HU-017`) | ![Mis sesiones escritorio](evidencias-hu018/03-mis-sesiones-inscritos-escritorio.png) |
| **RNF-001 (`360×800 px`):** Vista móvil de `/colaborador/mis-sesiones` sin desplazamiento horizontal (`scrollWidth <= 360`) ni solapamiento en el encabezado | ![Mis sesiones móvil 360px](evidencias-hu018/04-mis-sesiones-movil-360px.png) |

---

## 4. Verificación Técnica Real (22/12/2026)

1. `npx prisma generate` y `npx tsc --noEmit` → `0` errores.
2. `npm run lint` → `0` errores y `0` advertencias.
3. `npm test` → **268/268 pruebas pasando** sobre `main` (`94a0400`, `0` fallos; `271/271` junto con `PR #46`).
4. `$env:AUTH_SECRET=""; npm run build` → compilación de producción exitosa (`EXIT 0`).
5. `db push` en MongoDB Atlas → ejecutado y verificado (`sesiones_capacitacion_capacitadorId_inicio_idx` e `inscripciones_sesion`).
6. **Uso de IA (`GC-17`):** Se empleó Antigravity bajo supervisión del autor (Alex Carpio) para ajustar el espaciado responsivo de las tablas de `HU-018` tras inspección visual a `360 px` y documentar la verificación E2E contra Atlas.

---

## 5. Riesgos de esta HU (Anexo A de `GUIA_DE_REVISION_PRUEBAS_CI_RIESGOS.md` y Diapositiva 8)

| ID | Categoría (4 P) y Previsibilidad | Riesgo (Anexo A y concurrencia) | P | I | Nivel | Estrategias (Prevención / Minimización / Contingencia) | Medida verificable (umbral) y estado | Responsable y Fecha |
|---|---|---|---|---|---|---|---|---|
| **R07** | Producto (Técnico) · Predecible | Acceso indebido a contenido o sesiones de otro capacitador o `/admin` por permisos mal aplicados | 3 | 5 | **Alto (15)** | **Prevención:** `exigirAdministrador` en rutas admin y validación `sesion.capacitadorId === usuario.id`. **Minimización:** `403` sin filtrar cuerpo. **Contingencia:** revocar rol o sesiones JWT del usuario. | `100 %` de accesos cruzados responden `403` en pruebas y en `next start`. Residual: bajo. Decisión: **D2 en CGB-91**. | Alex Carpio (`164563`) · `22/12/2026` |
| **R15** | Producto / Negocio (Ético-Legal) · Conocido | Tratamiento de datos personales de inscritos sin minimización o sin informar en el aviso (Ley N.º 29733) | 3 | 5 | **Alto (15)** | **Prevención:** `exigirCapacitador` exige aviso vigente, `sanitizarInscritosSesion` expone solo `{ nombre, email }` y `main` (`9912094`) informa este acceso en «Quién accede». **Minimización:** `0` campos sensibles en API. **Contingencia:** subir versión del aviso exigiendo re-aceptación. | `0` campos fuera de `nombre` y `email` en capturas `03`–`04` y pruebas. Residual: bajo (`9912094` ya integrado en `main`). | Alex Carpio (`164563`) y Héctor Barazorda · `22/12/2026` |
| **R21** | Producto (Técnico) · Predecible | Doble asignación simultánea en sesiones solapadas o sesiones futuras que queden asignadas tras baja (`HU-024`) | 3 | 4 | **Alto (12)** | **Prevención:** cola por capacitador + `prisma.$transaction` bloqueando `User` y validando solape (`PR #46`), revocación por `fin > ahora` y liberación en baja. **Minimización:** `409` con `sesionConflicto`. **Contingencia:** reasignar responsable en `/admin/sesiones`. | En sonda simultánea (`PR #46`): `1` éxito y `1` rechazo `409` (`<= 1` sesión asignada). Residual: bajo. | Alex Carpio (`164563`) · `22/12/2026` |
| **R09** | Producto (Infraestructura) · Predecible | Caída de MongoDB Atlas, consultas `N+1` o falta de índice compuesto | 3 | 5 | **Alto (15)** | **Prevención:** índice `sesiones_capacitacion_capacitadorId_inicio_idx` creado en Atlas y lectura única con `include.inscripciones` (`PR #46`). **Minimización:** `503` + log `[capacitadores]`. **Contingencia:** failover del clúster Atlas / restauración de respaldo. | `1` consulta `findMany` para `N` sesiones y `0` residuos `[DEMO HU-018]` en Atlas. Residual: bajo. | Alex Carpio (`164563`) · `22/12/2026` |
| **R03** | Persona / Proyecto · Conocido | Dependencia de pocas personas con conocimiento exclusivo del módulo | 3 | 4 | **Alto (12)** | **Prevención:** 4 capas documentadas, pruebas por criterio y revisión cruzada en GitHub. **Minimización:** evidencias reproducibles. **Contingencia:** guía de traspaso en `HU018-DISENO-Y-TRAZABILIDAD.md`. | `100 %` de criterios `CA-01..05` con pruebas automatizadas y capturas E2E. Residual: bajo. | Alex Carpio (`164563`) · `22/12/2026` |
| **R14** | Proyecto · Conocido *(ocurrido y cerrado)* | Cierre del semestre y dependencia de `HU-016` / `HU-017` para verificar inscritos reales | 4 | 4 | **Alto (16)** | **Prevención:** interfaz `RepositorioCapacitadores` desacoplada. **Minimización:** integración temprana (`PR #36`). **Contingencia:** validación E2E apenas se fusionó `HU-017` (`8408de5`). | **Cerrado el 22/12/2026:** `HU-016`, `017` y `018` verificadas extremo a extremo en Atlas. Decisión: **D1 en CGB-81**. | Alex Carpio (`164563`) · `22/12/2026` |

- **Supervisión continua y lecciones aprendidas (`RIE-12`, `RIE-15`):** Se registró como lección técnica que las invariantes sobre el conjunto de sesiones de un capacitador requieren bloqueo del documento padre (`User`) dentro de `prisma.$transaction` y acotación temporal (`fin > ahora`) mientras no exista estado `REALIZADA` (`PR #46`). Supervisión continua mediante CI y logs `[capacitadores]` en Dokploy (`Alex Carpio / Edmil Saire`, `23/12/2026`).
