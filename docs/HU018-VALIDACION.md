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
| **RNF-002** | Idioma español | **Medido en navegador y pruebas:** 100 % de encabezados, etiquetas de formulario, botones, estados (`Activa`, `PROGRAMADA`), fechas formateadas en `es-PE` (`America/Lima`) y alertas HTTP (`409`, `403`) en español. |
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
| **CA-02 / RNF-008 / RNF-010:** Sesión 1 mostrando `Responsable: [DEMO HU-018] Ing. Marco Salas` e inscrita activa, y alerta `role="status"` del rechazo `409` al intentar asignarlo a la Sesión 2 solapada | ![Conflicto de horario 409](evidencias-hu018/02-conflicto-horario-409-alerta.png) |
| **CA-03 / RNF-007 (`1280×800 px`):** Vista `/colaborador/mis-sesiones` del capacitador mostrando únicamente su sesión asignada y los datos mínimos (`Nombre` y `Correo`) de la inscrita real (`HU-017`) | ![Mis sesiones escritorio](evidencias-hu018/03-mis-sesiones-inscritos-escritorio.png) |
| **RNF-001 (`360×800 px`):** Vista móvil de `/colaborador/mis-sesiones` sin desplazamiento horizontal (`scrollWidth <= 360`) ni solapamiento en el encabezado | ![Mis sesiones móvil 360px](evidencias-hu018/04-mis-sesiones-movil-360px.png) |

---

## 4. Verificación Técnica Real (22/12/2026)

1. `npx prisma generate` y `npx tsc --noEmit` → `0` errores.
2. `npm run lint` → `0` errores y `0` advertencias.
3. `npm test` → **266/266 pruebas pasando** (`0` fallos).
4. `$env:AUTH_SECRET=""; npm run build` → compilación de producción exitosa (`EXIT 0`).
5. `db push` en MongoDB Atlas → ejecutado y verificado (`sesiones_capacitacion_capacitadorId_inicio_idx` e `inscripciones_sesion`).
6. **Uso de IA (`GC-17`):** Se empleó Antigravity bajo supervisión del autor (Alex Carpio) para ajustar el espaciado responsivo de las tablas de `HU-018` tras inspección visual a `360 px` y documentar la verificación E2E contra Atlas.

---

## 5. Riesgos de esta HU (Anexo A de `GUIA_DE_REVISION_PRUEBAS_CI_RIESGOS.md`)

| ID | Riesgo (Anexo A) | P | I | Nivel | Qué hace esta HU | Riesgo residual y decisión |
|---|---|---|---|---|---|---|
| **R07** | Acceso indebido a contenido o datos de otra área u organización por permisos mal aplicados | 3 | 5 | Alto (15) | Exige `ADMINISTRADOR` en `/admin` y APIs administrativas (`403` para `CAPACITADOR`), valida `sesion.capacitadorId === usuario.id` (`403` en sesiones ajenas) y comprobó `403` en vivo sobre `next start`. | Residual: bajo. Decisión del PO: **D2 registrada en CGB-91**. |
| **R15** | Tratamiento de datos personales (nombre, correo, progreso) sin consentimiento claro, contra la Ley 29733 | 3 | 5 | Alto (15) | Exige aviso de privacidad vigente aceptado (`usuarioConAviso()` / `exigirCapacitador`) y limita los datos de inscritos reales de `HU-017` visibles al capacitador estrictamente a `nombre` y `correo`. | Residual: bajo. Decisión del PO: ninguna pendiente. |
| **R09** | Caída o límite del plan de MongoDB Atlas, o cambios de esquema sin migración (`db push`) | 3 | 5 | Alto (15) | Índice `sesiones_capacitacion_capacitadorId_inicio_idx` ya creado en Atlas y limpieza verificada de los registros temporales `[DEMO HU-018]`. | Residual: bajo. Decisión del PO: ninguna pendiente. |
| **R03** | Dependencia de pocas personas con conocimiento exclusivo de un módulo | 3 | 4 | Alto (12) | Documenta las 4 capas, la conexión con `InscripcionSesion` (`HU-017`) y las evidencias reproducibles en `docs/HU018-DISENO-Y-TRAZABILIDAD.md` y `docs/HU018-VALIDACION.md`. | Residual: bajo. Decisión del PO: ninguna pendiente. |
| **R14** | Cierre del semestre: el alcance supera lo posible antes de la entrega final | 4 | 4 | Alto (16) | Con `HU-017` (`8408de5`) y `HU-018` (`d7c396a`) integradas y verificadas extremo a extremo en Atlas, queda habilitada `HU-019` (asistencia). | Residual: bajo para `HU-018`. Decisión del PO: **D1 registrada en CGB-81**. |
