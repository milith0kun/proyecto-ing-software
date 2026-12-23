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
- **Base de datos compartida (Atlas):** no se ejecutó `prisma db push` desde esta rama; tras fusionar a `main`, quien administre Atlas aplicará el esquema (`SolicitudDerechos` e índices, más campos opcionales `desactivadoEn`, `motivoBaja`, `anonimizadoEn` en `Colaborador`). La transacción Prisma de baja (`tx.sesion.deleteMany`) se verificó con repositorio en memoria y no contra Atlas en vivo.

## Requisitos No Funcionales (RNF) comprobados por ID

- **RNF-001 (Responsive):** vistas `/colaborador/mis-datos` y `/admin/derechos-datos` construidas con layout adaptativo (`grid` / `flex-wrap`) y compiladas en `npm run build`. *(Captura visual en navegador contra Atlas pendiente hasta `db push` de `solicitudes_derechos`.)*
- **RNF-002 (Español):** etiquetas, alertas `role="alert"`/`role="status"`, opciones de formulario y mensajes de `ErrorDerechosDatos` 100 % en español.
- **RNF-005 (Acceso interno):** todas las rutas exigen `exigirSesionInterna` (con validación de aviso vigente de `HU-023` y verificación `Same-Origin` en mutaciones) y las rutas administrativas exigen rol `ADMINISTRADOR`.
- **RNF-007 (Minimización y privacidad):** saneamiento explícito sin `passwordHash` ni `tokenActivacion`, aislamiento estricto por sesión y anonimización irreversible (`anon-<hex>@anonimizado.cgb.invalid`).
- **RNF-008 (Consistencia visual):** reutiliza `CabeceraAdminCgb`, `MarcaCgb`, `PieCgb`, `tarjeta-cgb`, `colaborador-hero` y `chip-estado`.
- **RNF-010 (Integridad del historial):** `SolicitudDerechos` usa `onDelete: Restrict`; ni la baja ni la anonimización eliminan `ProgresoCapacitacion`, `IntentoEvaluacion` ni `AceptacionAviso`.

## Ciclo TDD y Uso de IA

- **T1 RED:** `tests/derechos-datos.test.mjs` ejecutada antes de implementar (`ERR_MODULE_NOT_FOUND`).
- **T2 GREEN:** esquema Prisma, dominio puro (`src/lib/derechos-datos.ts`), adaptador (`src/lib/repositorio-derechos-datos.ts`), controlador (`src/lib/controlador-derechos-datos.ts`) y 7 rutas `route.ts` delgadas (`5/5` en verde).
- **T3 REFACTOR:** cliente HTTP (`src/lib/derechos-datos-cliente.ts`) y vistas accesibles `/colaborador/mis-datos` y `/admin/derechos-datos`.
- **Uso de IA:** Se utilizó Antigravity / Gemini como apoyo en redacción de pruebas TDD, implementación en 4 capas y documentación; todas las propuestas fueron revisadas contra los criterios de `CGB-121` y verificadas con ejecución local de `npx prisma generate`, `npm test`, `npm run lint`, `npx tsc --noEmit` y `npm run build`.
