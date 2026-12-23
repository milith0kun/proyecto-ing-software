# HU-015 / CGB-71 — Diseño y trazabilidad de reportes

## Decisión arquitectónica

HU-015 mantiene el monolito modular en capas de CGB Academy:

- Vista: `src/app/admin/reportes/page.tsx` presenta KPI, filtros, tabla paginada y expediente.
- Controlador: `src/app/api/reportes/metres/route.ts` valida sesión, rol y filtros HTTP; delega cálculos y datos.
- Dominio: `src/lib/reportes.ts` calcula métricas, aplica filtros y genera CSV sin depender de HTTP o Prisma.
- Repositorio: `src/lib/repositorio-reportes.ts` lee colaboradores, puestos, áreas, rutas, progresos e intentos con Prisma.
- Datos: modelos existentes de MongoDB Atlas mediante Prisma; esta HU no crea modelos ni modifica el esquema.

## Propiedad y privacidad

El reporte solo permite `ADMINISTRADOR`. La identidad sale de la sesión persistida y el rol se valida en `exigirAdministrador`, no en el cuerpo ni en parámetros. Los datos personales mostrados se limitan a nombre, correo, puesto, área y progreso necesario para supervisión. R15 exige una política y consentimiento visibles; R16 exige comunicar que el progreso no se usa para sancionar sin información previa.

## Trazabilidad

| Tarea Jira | Criterio | Evidencia |
|---|---|---|
| CGB-72 T1 RED | CA-01 a CA-04 | `tests/reportes.test.mjs` |
| CGB-73 T2 GREEN | CA-01 a CA-04 | `src/lib/reportes.ts`, `src/lib/repositorio-reportes.ts`, `/api/reportes/metres` |
| CGB-74 T3 REFACTOR | CA-01 a CA-04 | `/admin/reportes`, estilos en `globals.css`, validación de filtros y Escape |
| CGB-75 T4 VALIDACIÓN | Cierre técnico | `docs/HU015-VALIDACION.md`, `npm test`, `npm run lint`, `npm run build` |

## RNF aplicables

- RNF-001 Responsive: filtros, KPI, tabla y modal tienen estilos móviles.
- RNF-002 Español: títulos, estados, filtros y mensajes visibles en español.
- RNF-005 Acceso interno: `/api/reportes/metres` exige administrador; pruebas 401/403.
- RNF-007 Minimización de datos: el reporte muestra solo atributos de supervisión necesarios.
- RNF-008 Consistencia visual: reutiliza header, tarjetas, botones y tokens CGB existentes.
- RNF-010 Integridad: solo realiza lecturas y no modifica avances, colaborador ni intentos.

## Riesgos

| Riesgo | Nivel | Control y estado |
|---|---|---|
| R07 Acceso indebido | Alto 15 | Sesión y rol; pruebas 401/403. Falta prueba real de aislamiento por área. |
| R09 MongoDB Atlas | Alto 15 | Consultas sin escritura; dependencia de Atlas documentada. Falta prueba con datos reales. |
| R15 Datos personales sin consentimiento | Alto 15 | Datos limitados y rol administrativo. Pendiente decisión/criterio de privacidad del PO. |
| R16 Uso sancionador del progreso | Medio 8 | Propósito preventivo definido en la historia. Pendiente comunicar y aprobar una política. |

## Límites

No se afirman aceptación manual, recorrido en Atlas ni aprobación humana. La carga/escala real debe medirse antes de declarar rendimiento; el filtrado actual trae los registros relacionados y calcula en memoria, por lo que se revisará si el volumen exige agregaciones del repositorio.

## Navegación y periodo

- Navegación: el panel administrativo enlaza `/admin/reportes` desde la barra de acciones.
- Periodo: el estado y el avance se presentan como vigentes al final de `hasta`; las finalizaciones posteriores quedan excluidas. Las notas solo incluyen intentos enviados dentro de `desde` a `hasta`.
