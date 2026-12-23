# HU-024 — Validación: Ejercer mis derechos sobre mis datos y gestionar bajas (`CGB-121`)

Responsable: Domingo Quispe (`Dev 2`). Rama: `feature/CGB-121-derechos-datos-bajas`.

## Problema y resultado

Atiende el riesgo ético-legal **R15** (Ley N.º 29733 — derechos de acceso, rectificación, cancelación y oposición sobre datos personales). Permite al colaborador ver y descargar en JSON toda la información que CGB Academy conserva sobre él (sin exponer contraseñas ni hashes) y registrar solicitudes ARCO; y permite al administrador resolver dichas solicitudes, dar de baja cuentas con revocación inmediata de sesiones activas y ejecutar la anonimización manual e irreversible una vez cumplido el plazo de conservación.

## Trazabilidad Criterios de Aceptación ↔ Pruebas (`tests/derechos-datos.test.mjs`)

| Criterio Jira | Implementación | Prueba automatizada |
|---|---|---|
| **CA-01 (Mis datos):** ver y descargar en JSON todo lo guardado sin contraseña ni hash; solo usa sesión | `GET /api/colaborador/mis-datos` (`?descargar=1`), `obtenerMisDatos`, `/colaborador/mis-datos` | `HU-024 CA-01: colaborador autenticado ve y descarga en JSON todos sus datos sin contraseña ni hash` |
| **CA-02 (Aislamiento):** colaborador A no accede a datos/solicitudes de B ni a rutas admin (`401`/`403`) | `manejarGetMisDatos`, `manejarGetSolicitudPropia`, `exigirSesionInterna` y guardia admin | `HU-024 CA-02: aislamiento estricto entre colaboradores y rechazo 401/403 a rutas ajenas o admin` |
| **CA-03 (Solicitudes ARCO):** crear en `PENDIENTE` (límite 9 vs 10 chars) y resolver `ATENDIDA`/`RECHAZADA` con motivo y fecha | `POST/GET /api/colaborador/solicitudes-datos`, `PATCH /api/admin/solicitudes-datos/[id]`, `/admin/derechos-datos` | `HU-024 CA-03: colaborador crea solicitud ARCO (límite 9 vs 10 chars) y admin la resuelve una sola vez` |
| **CA-04 (Baja):** desactiva cuenta (`DESACTIVADO`, distinto de `PENDIENTE_ACTIVACION`), revoca sesiones (`401` inmediato) y conserva historial | `POST /api/admin/colaboradores/[id]/baja`, `darDeBajaColaborador`, `desactivarColaborador` (`$transaction`) | `HU-024 CA-04: baja desactiva cuenta, revoca sesiones activas (401 inmediato), distingue de pendiente y conserva historial` |
| **CA-05 (Anonimización manual — D8):** exige baja previa y plazo exacto al milisegundo (`PLAZO_CONSERVACION_DIAS`), irreversible y conserva agregados | `POST /api/admin/colaboradores/[id]/anonimizar`, `anonimizarColaborador`, `obtenerPlazoConservacionDias` | `HU-024 CA-05 límites: anonimización manual exige baja previa y plazo exacto al milisegundo, es irreversible y conserva agregados` |

## Decisiones del PO y Base de Datos

- **Decisión D8 (22/12/2026 en Jira `CGB-121`):** la anonimización es **manual**, ejecutada por un administrador tras solicitud documentada; no hay tareas programadas automáticas en este incremento.
- **Decisión D4 (plazo de conservación):** parametrizado vía `PLAZO_CONSERVACION_DIAS` con valor por defecto **`365` días** (vínculo + 12 meses, coherente con el aviso de privacidad de `HU-023` y las decisiones registradas en `CGB-116` y `CGB-121`).
- **Base de datos compartida (Atlas) y prueba real de baja (`22/12/2026 21:17 America/Lima`):** tras el `prisma db push` ejecutado al fusionar el PR #37 (`608392a`), se ejecutó la transacción real `crearRepositorioDerechosDatosPrisma().desactivarColaborador(...)` contra MongoDB Atlas con un usuario, colaborador, solicitud en `solicitudes_derechos` y 2 sesiones temporales activas en `sesiones`:
  - `sesionesAntes`: `2` → `sesionesDespues`: **`0`** (`tx.sesion.deleteMany` eliminó las sesiones activas realmente dentro de `prisma.$transaction`).
  - `userActivoDespues`: **`false`**, `colaboradorEstadoDespues`: **`DESACTIVADO`**, `desactivadoEnRegistrado`: **`true`**.
  - `solicitudesConservadas`: **`1`** (constancia histórica preservada en `solicitudes_derechos`).
  - Limpieza inmediata verificada: todos los registros temporales fueron eliminados (`LIMPIEZA_ATLAS_RESIDUAL=0`).

## Evidencia visual en navegador (`docs/evidencias-hu024/`)

Verificación manual en Google Chrome contra el servidor local conectado a MongoDB Atlas (`22/12/2026`):

1. **«Mis datos y solicitudes» en escritorio (`RNF-002`, `RNF-008`):** [01-mis-datos-escritorio.png](evidencias-hu024/01-mis-datos-escritorio.png) — muestra datos propios, aceptación de aviso (`1`), botón *Descargar mis datos (JSON)*, textos 100 % en español y paleta oficial CGB Academy.
2. **«Mis datos y solicitudes» en vista móvil `390×844` (`RNF-001`):** [02-mis-datos-movil.png](evidencias-hu024/02-mis-datos-movil.png) — tarjetas, botón y resumen adaptados sin desbordamiento horizontal *(observación menor: en el encabezado móvil el botón «Volver a mi espacio» roza ligeramente la marca `CGB Academy`)*.
3. **Panel admin «Solicitudes de derechos y bajas» (`RNF-002`, `RNF-008`, D4):** [03-admin-derechos-datos.png](evidencias-hu024/03-admin-derechos-datos.png) — muestra plazo vigente de **365 días**, filtro de Solicitudes ARCO y sección de Bajas y anonimización.

## Requisitos No Funcionales (RNF) comprobados por ID

- **RNF-001 (Responsive):** medido manualmente en navegador (escritorio y móvil `390×844`) en [01-mis-datos-escritorio.png](evidencias-hu024/01-mis-datos-escritorio.png) y [02-mis-datos-movil.png](evidencias-hu024/02-mis-datos-movil.png); contenido y tarjetas sin desbordamiento horizontal.
- **RNF-002 (Español):** verificado manualmente en [01-mis-datos-escritorio.png](evidencias-hu024/01-mis-datos-escritorio.png) y [03-admin-derechos-datos.png](evidencias-hu024/03-admin-derechos-datos.png) (etiquetas, alertas ARIA, filtros y mensajes `ErrorDerechosDatos` 100 % en español).
- **RNF-005 (Acceso interno):** todas las rutas exigen `exigirSesionInterna` (con validación de aviso vigente de `HU-023` y verificación `Same-Origin` en mutaciones) y las rutas administrativas exigen rol `ADMINISTRADOR`.
- **RNF-007 (Minimización y privacidad):** saneamiento explícito sin `passwordHash` ni `tokenActivacion`, aislamiento estricto por sesión y anonimización irreversible (`anon-<hex>@anonimizado.cgb.invalid`).
- **RNF-008 (Consistencia visual):** comprobado visualmente en [01-mis-datos-escritorio.png](evidencias-hu024/01-mis-datos-escritorio.png) y [03-admin-derechos-datos.png](evidencias-hu024/03-admin-derechos-datos.png) (`CabeceraAdminCgb`, `MarcaCgb`, `PieCgb`, `tarjeta-cgb`, `colaborador-hero` y paleta CGB Academy).
- **RNF-010 (Integridad del historial):** `SolicitudDerechos` usa `onDelete: Restrict`; ni la baja ni la anonimización eliminan `ProgresoCapacitacion`, `IntentoEvaluacion` ni `AceptacionAviso`.

## Gestión de riesgos (RIE-01 a RIE-16)

| ID | Riesgo (causa → efecto) | Categoría | Tipo | Prob. / Efecto / Nivel | Estrategia y medida verificable | Contingencia | Responsable y fecha | Riesgo residual |
|---|---|---|---|---|---|---|---|---|
| **R15** | Tratamiento o retención de datos personales sin ejercer derechos ARCO ni anonimización completa (incluidos textos libres) → incumplimiento de la Ley N.º 29733 | Ético / Legal (AG-C01.02) | Conocido | Media / Alto / **Alto** | **Prevenir y minimizar:** exportación JSON sin secretos, solicitudes ARCO trazables, plazo D4 de 365 días al milisegundo y limpieza de `motivoBaja`, `detalle` y `motivoResolucion` al anonimizar (`tests/derechos-datos.test.mjs`). | Atender solicitud documentada por canal administrativo y ejecutar anonimización manual en `/admin/derechos-datos`. | Domingo Quispe / PO (22/12/2026) | Bajo (pendiente confirmación formal del titular y correo legal en D4). |
| **R-ANON** | Anonimización manual ejecutada por error sobre una cuenta activa o antes del plazo → pérdida irreversible de identidad del colaborador | Operativo / Datos | Conocido | Baja / Alto / **Medio** | **Prevenir:** bloqueo de dominio (`409`) si el estado no es `DESACTIVADO` o si `ahora < desactivadoEn + 365 días`, verificado al milisegundo en `tests/derechos-datos.test.mjs`. | Restauración desde respaldo de MongoDB Atlas y registro del incidente. | Domingo Quispe / Integrador (22/12/2026) | Muy bajo. |
| **R-EXP** | *(Ocurrido)* Nuevas historias (`HU-017`) agregan datos personales no incluidos en la exportación inicial → expediente «Mis datos» incompleto | Técnico / Integración | Ocurrido (22/12/2026) | Ocurrido / Medio / **Cerrado** | **Mitigado:** incorporadas `inscripcionesSesion` en `obtenerExpedienteUsuario` con prueba sobre el adaptador Prisma real; regla de equipo: toda HU nueva que guarde datos personales actualiza la exportación en su PR. | Actualizar `repositorio-derechos-datos.ts` y volver a exportar el JSON al solicitante. | Domingo Quispe (22/12/2026) | Bajo (se amplía con asistencia al fusionarse `PR #40`). |

## Ciclo TDD y Uso de IA

- **T1 RED:** `tests/derechos-datos.test.mjs` ejecutada antes de implementar (`ERR_MODULE_NOT_FOUND`).
- **T2 GREEN:** esquema Prisma, dominio puro (`src/lib/derechos-datos.ts`), adaptador (`src/lib/repositorio-derechos-datos.ts`), controlador (`src/lib/controlador-derechos-datos.ts`) y 7 rutas `route.ts` delgadas (`5/5` en verde).
- **T3 REFACTOR:** cliente HTTP (`src/lib/derechos-datos-cliente.ts`) y vistas accesibles `/colaborador/mis-datos` y `/admin/derechos-datos`.
- **Uso de IA:** Se utilizó Antigravity / Gemini como apoyo en redacción de pruebas TDD, implementación en 4 capas y documentación; todas las propuestas fueron revisadas contra los criterios de `CGB-121` y verificadas con ejecución local de `npx prisma generate`, `npm test`, `npm run lint`, `npx tsc --noEmit` y `npm run build`.

## Verificación y correcciones del 23/12/2026

Aplicación compilada y levantada en local contra una base temporal de Atlas con datos ficticios (no la base real). No es una comprobación en producción.

- CA-04: la baja dejaba activas las inscripciones a sesiones futuras. Ahora las cancela y libera el cupo, y conserva las pasadas como historial; regresión en `tests/derechos-datos.test.mjs`.
- Recorrido en Edge: descarga de «Mis datos», solicitud, resolución y baja desde la pantalla.
