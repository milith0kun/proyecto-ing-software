# HU-019 — Validación: Registrar y consultar la asistencia (`CGB-96`)

Responsable: Domingo Quispe (`Dev 2`). Rama: `feature/CGB-96-registrar-asistencia`.

## Problema y resultado

Implementa el control de participación en sesiones de capacitación interna (`HU-016`, `HU-017` y `HU-018`): el **Capacitador asignado** marca y corrige la asistencia de los inscritos activos (conservando el historial de cambios con fecha y autor), el **Colaborador** consulta únicamente «Mi asistencia» (mitigando el riesgo R16 de exposición indebida de datos personales) y el **Administrador** consulta el resumen agregado por sesión con fórmula visible (`presentes ÷ inscritos activos × 100`, redondeado al entero; `0 %` sin inscritos).

## Trazabilidad Criterios de Aceptación ↔ Pruebas (`tests/asistencia.test.mjs`)

| Criterio Jira | Implementación | Prueba automatizada |
|---|---|---|
| **CA-01 (Marcar):** sesión ya iniciada (`ahora >= inicio`) e inscrito `ACTIVO`; marca `PRESENTE`/`AUSENTE`/`JUSTIFICADO` con fecha y autor; antes del inicio se rechaza | `PUT /api/sesiones/[id]/asistencia`, `marcarAsistencia` | `HU-019 CA-01 límites: rechaza 1 ms antes del inicio, acepta en el instante exacto y valida estados/inscripción` |
| **CA-02 (Corregir):** rige el nuevo valor y el anterior queda en `historial` con fecha y autor; repetir el mismo estado no duplica historial | `marcarAsistencia`, `AsistenciaSesion.historial` (`CambioAsistencia[]`) | `HU-019 CA-02: corregir asistencia conserva el valor anterior en el historial con fecha y autor` |
| **CA-03 (Alcance):** otro capacitador, colaborador, administrador intentando marcar o anónimo reciben `403`/`401`; solo inscritos de esa sesión (`404` si es de otra) | `manejarPutAsistenciaSesion`, `exigirCapacitador`, validación `capacitadorId` y `sesionId` | `HU-019 CA-03: solo el capacitador asignado marca a inscritos de su sesión; otros reciben 401/403/404` |
| **CA-04 (Consulta propia):** colaborador abre «Mi asistencia» y ve solo sus sesiones con su estado; nunca las de otra persona (`403` ante `usuarioId` ajeno) | `GET /api/colaborador/mi-asistencia`, `/colaborador/mi-asistencia` | `HU-019 CA-04: colaborador consulta solo Mi asistencia y nunca la de otra persona` |
| **CA-05 (Resumen):** admin consulta presentes, ausentes, justificados y `% = presentes ÷ inscritos activos × 100` redondeado al entero (`0 %` sin inscritos, fórmula visible) | `GET /api/admin/asistencia`, `calcularResumenAsistencia`, `/admin/asistencia` | `HU-019 CA-05: resumen del administrador calcula presentes, ausentes, justificados, porcentaje redondeado y fórmula visible` |

## Requisitos No Funcionales (RNF) por ID

- **RNF-001 (Responsive):** vistas `/colaborador/mi-asistencia`, `/colaborador/mis-sesiones/[sesionId]/asistencia` y `/admin/asistencia` con encabezados `flex-wrap`, contenedores fluidos y tabla desplazable horizontalmente (`overflow-x: auto`), compiladas en `npm run build`. *(Medición visual en navegador contra Atlas pendiente hasta `db push` de `asistencias_sesion`.)*
- **RNF-002 (Español):** etiquetas, alertas `role="alert"`/`role="status"`, estados, fórmula visible y mensajes de `ErrorAsistencia` 100 % en español.
- **RNF-005 (Acceso interno):** `exigirCapacitador`, `exigirSesionInterna` y guardia de administrador (incluyen verificación de aviso de privacidad `HU-023` y `Same-Origin` en mutaciones).
- **RNF-007 (Minimización y privacidad / R16):** el colaborador solo accede a su propia asistencia desde su sesión; la nómina con correos solo la ven el capacitador asignado y el administrador.
- **RNF-008 (Consistencia visual):** reutiliza `CabeceraAdminCgb`, `MarcaCgb`, `PieCgb`, `tarjeta-cgb`, `colaborador-hero` y `chip-estado` sin duplicar la barra de cierre de sesión del layout de administración.
- **RNF-010 (Integridad del historial):** `AsistenciaSesion` usa `onDelete: Restrict` y conserva todas las correcciones en `historial: CambioAsistencia[]`.

## Gestión de riesgos (RIE-01 a RIE-16)

| ID | Riesgo (causa → efecto) | Categoría | Tipo | Prob. / Efecto / Nivel | Estrategia y medida verificable | Contingencia | Responsable y fecha | Riesgo residual |
|---|---|---|---|---|---|---|---|---|
| **R16** | Exposición o uso indebido del dato personal de asistencia para evaluar o sancionar sin control → vulneración de privacidad del colaborador | Ético / Legal (AG-C01.02) | Conocido | Media / Alto / **Alto** | **Minimizar:** aislar «Mi asistencia» por sesión (`403` ante `usuarioId` ajeno), bloquear lectura de nómina a otros capacitadores (`403`), actualizar aviso de privacidad (`v1.2-borrador`) e incluir asistencia en exportación «Mis datos» (`tests/asistencia.test.mjs`). | Revocar permisos de capacitador en `/admin/capacitadores` y atender solicitud de oposición vía `HU-024`. | Domingo Quispe / PO (22/12/2026) | Bajo (pendiente definición de política organizacional del PO sobre uso del dato). |
| **R07** | Pérdida de historial de correcciones ante dos ediciones simultáneas → incumplimiento de trazabilidad (`RNF-010`) | Técnico / Datos | Conocido | Baja / Alto / **Medio** | **Prevenir:** anexar correcciones con operación atómica `historial: { push: cambio }` en `repositorio-asistencia.ts` + prueba concurrente en `tests/asistencia.test.mjs`. | Auditoría manual por `registradoPorId`/`registradoEn` y corrección controlada desde nómina. | Domingo Quispe (22/12/2026) | Muy bajo. |
| **R-ORG** | *(Ocurrido)* Reasignación de `HU-019` desde Héctor a Domingo tras el bloqueo de `HU-016`/`HU-017` → compresión de tiempo antes de la exposición | Proyecto / Cronograma | Ocurrido (22/12/2026) | Ocurrido / Medio / **Cerrado** | **Mitigado:** se documentó la reasignación en Jira (`comentario 10188`) y se ejecutó TDD en 4 capas tras fusionarse `HU-017`. | Priorizar fusión de `PR #40` antes del cierre del Sprint 4. | Edmil (PO) / Domingo (22/12/2026) | Cerrado tras apertura de `PR #40`. |

## Base de datos compartida, TDD y Uso de IA

- **Atlas:** no se ejecutó `prisma db push` desde esta rama; al fusionar a `main`, quien administre Atlas sincronizará `asistencias_sesion` y su índice único `inscripcionId`.
- **Atlas, 23/12/2026 (tras fusionar el PR #40, `719a3e7`):** por encargo de Edmil (PO y administrador) se creó solo `asistencias_sesion_inscripcionId_key` (único) con `createIndexes`; no se ejecutó `db push` ni se tocaron otros índices o documentos.
- **Ciclo TDD:** T1 RED (`tests/asistencia.test.mjs` → `ERR_MODULE_NOT_FOUND`), T2 GREEN (modelo, dominio, repositorio, controlador y 3 rutas → `5/5` OK), T3 REFACTOR (cliente HTTP y 3 vistas accesibles), T4 VALIDACIÓN (`npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`).
- **Uso de IA:** Se utilizó Antigravity / Gemini como apoyo en pruebas TDD, implementación en 4 capas y documentación; todas las propuestas fueron revisadas contra `CGB-96` y verificadas localmente.
