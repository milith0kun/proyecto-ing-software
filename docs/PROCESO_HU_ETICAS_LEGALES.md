# HU nuevas para completar lo que pide el enunciado (funcional, ético y de seguridad)

**Estado:** propuesta del equipo, revisada el 21/12/2026 contra Jira (proyecto CGB), `main` (3c6200c) y las guías del repositorio. **Cargada en Jira el 21/12/2026 (CGB-81 a CGB-130), asignada a los Sprints 3 y 4 (futuros, sin fechas) o dejada en el backlog, con responsable, y no aprobada por el Product Owner.** Los puntos (SP) son una estimación inicial que se confirma con Planning Poker.  
**Regla:** las historias ya hechas o en curso (HU-001 a HU-015) **no se modifican ni se reabren**. Lo que falta se cubre solo con historias nuevas, y solo con lo que el enunciado del proyecto (IF614, 2026-2) pide o con lo ético, legal y de seguridad que es importante (rúbrica AG-C01). Lo demás queda fuera.  
**Aviso:** las normas citadas orientan el análisis; no son asesoría jurídica ni declaran cumplimiento.

## 1. Qué pide el enunciado y qué cubre hoy el sistema

Estado de Jira y GitHub consultado el 21/12/2026. La última actividad en GitHub es del 18/11/2026; no hay PR nuevos desde entonces.

| Función del enunciado | Cobertura hoy | Historia nueva |
|---|---|---|
| Gestión de usuarios: registro, inicio de sesión, roles | Inicio de sesión y dos roles: HU-001 (Finalizada). Registro por el administrador: HU-009 (CGB-41, «DESARROLLO»; PR #18 abierto con cambios solicitados) | — (el rol de capacitador va en HU-018) |
| Gestión de capacitaciones: crear, editar, eliminar, consultar | Cubierto: HU-002 a HU-006 (Finalizadas). Falta **programar** (fecha, horario, cupo) | HU-016 |
| Gestión de participantes: registrar e inscribir | Registrar: HU-009 (en desarrollo). Falta **inscribir** en una sesión | HU-017 |
| Gestión de capacitadores: registrar y asignar | No existe | HU-018 |
| Control de asistencia: registrar y consultar | No existe | HU-019 |
| Evaluaciones: crear y registrar calificaciones | Configurar: HU-013 (Finalizada). Realizar: HU-014 (CGB-66, «Revisión»; PR #13 con cambios solicitados) | — |
| Certificados: generar y descargar | No existe. Jira (HU-011 CA-05) y el informe (§3.2) los excluyen del MVP | HU-020 |
| Notificaciones: recordatorios y avisos | No existe envío de correo en `main`; HU-010 (CGB-46, «Revisión»; PR #11 con cambios solicitados) lo introduce | HU-021 |
| Reportes: capacitaciones, participantes y asistencia | HU-015 (CGB-71, «Tareas por hacer», sin código) cubre el avance de la ruta de onboarding, con filtros y CSV | HU-022 (solo sesiones, sin repetir HU-015) |

Las funciones del enunciado son «de referencia» («se puede tomar como referencia…»). Incorporarlas amplía el alcance original del informe (§3.2) y agrava R14 (alcance mayor que el tiempo), cuya mitigación es «congelar alcance»; esa es una decisión del PO (D1, sección 5).

## 2. Cómo se captan las HU éticas y legales (seis pasos)

| # | Paso | Quién | Salida |
|---|---|---|---|
| 1 | **Detectar:** aplicar las ocho preguntas de abajo a cada historia en el refinamiento y a cada riesgo «Ético/Legal» o «Seguridad» de la matriz (R06 a R08, R15 a R18). | Equipo | Respuestas Sí / No / No sé |
| 2 | **Decidir si merece historia:** solo se crea una HU si el hallazgo es importante (afecta datos de personas, seguridad de acceso o una exigencia del enunciado). Lo demás se registra como riesgo aceptado. | PO + equipo | HU o riesgo aceptado |
| 3 | **Redactar** con la plantilla de Jira (la de HU-011 y HU-012): historia, necesidad y evidencia, criterios, RNF, dependencias, riesgo, impacto AG-C01, decisión del PO. | Desarrollador | Historia |
| 4 | **Validar** con el PO (la «conversación»); lo que exige criterio legal se marca *pendiente de revisión legal*. | PO | Decisión registrada en un comentario de Jira |
| 5 | **Priorizar** con MoSCoW y estimar con Planning Poker; entra al sprint según la capacidad. Jira registra 21 SP planificados en el Sprint 1 y 32 en el Sprint 2 (ninguno cerrado). | PO + equipo | Sprint Backlog |
| 6 | **Verificar y cerrar** con la Definition of Done (docs/definition-of-done.md) y dejar evidencia. | Autor + revisor | Evidencia en el PR |

**Las ocho preguntas:** (1) ¿hay datos personales? (2) ¿se pide solo lo indispensable y se sabe para qué? (3) ¿la persona está informada y consintió? (4) ¿puede ver, corregir u oponerse, y cuánto se conserva? (5) ¿quién accede y qué pasa ante abuso? (6) ¿podrían usarse los datos en su contra? (7) ¿se puede usar con teclado o lector de pantalla? (8) ¿qué impacto y qué norma aplica?

Resultado del paso 1 sobre el sistema actual: lo importante es (a) el consentimiento y los derechos sobre los datos personales (R15) y (b) la seguridad del acceso (R06, R08 y el abuso de credenciales, que la matriz no recoge). La accesibilidad (R18), las licencias del contenido (R17), la bitácora de auditoría y los indicadores de impacto se evaluaron y se dejan **fuera** por prescindibles; el informe los menciona como mejora futura.

## 3. Historias nuevas (HU-016 a HU-025): 60 SP

El borrador sumaba 46 SP; la revisión del 21/12/2026 reestimó cada historia según la complejidad de sus criterios y del trabajo que exige, y el total es 60 SP. **Son estimaciones provisionales** hechas por el asistente a partir de los criterios y del código; **no se hizo Planning Poker con el equipo**, que debe confirmarlas o cambiarlas. Escala: 2, 3, 5, 8 y 13; HU-001 a HU-015 usan solo 2, 3 y 5 (promedio 3,9 SP) y los pesos se calibraron comparando cada historia con una equivalente de ese grupo; 8 y 13 superan todo lo hecho hasta ahora. Cada historia sigue la plantilla de HU-011 y HU-012: tipo **Tarea**, sin épica (HU-001 a HU-015 no usan épicas; el proyecto tiene el tipo pero ninguna), sin componentes, estado inicial «Tareas por hacer» y subtareas T1 a T4. Las claves son las reales que Jira asignó al crearlas el 21/12/2026: cada historia y, a continuación, sus cuatro subtareas.

| HU | SP (provisional) | Borrador | Por qué |
|---|---|---|---|
| HU-016 | 5 | 5 | Modelo nuevo y CRUD con validación de fechas en America/Lima, historial de cambios, cancelación y permisos; sin concurrencia ni servicios externos. |
| HU-017 | 5 | 5 | Inscripción con control de cupo (condición de carrera entre dos inscripciones), baja de la inscripción y listado propio; depende de HU-016. |
| HU-018 | 5 | 3 | Rol nuevo que toca el núcleo de autenticación (la lista de roles está repetida en varios archivos), más CRUD de capacitadores y su asignación a sesiones. |
| HU-019 | 3 | 5 | Comparable a HU-012 (registrar avance, 3 SP): un registro por inscrito con tres actores que consultan y reglas de plazo; sin modelo complejo. |
| HU-020 | 8 | 3 | PDF con dependencia nueva (exige npm audit), código aleatorio de 128 bits, página pública de verificación con límite de frecuencia y tratamiento de datos anonimizados. |
| HU-021 | 13 | 5 | Adaptador de correo, tarea programada (hoy no existe ningún mecanismo), reintentos, idempotencia, baja de recordatorios y proveedor externo aún sin decidir (D7); se recomienda dividirla. |
| HU-022 | 5 | 5 | Consultas agregadas y CSV con el exportador de HU-015; sin modelo de datos nuevo, pero hay que comprobar el rendimiento. |
| HU-023 | 3 | 5 | Comparable a HU-001 (acceso al área interna, 3 SP): una pantalla de aceptación, un registro versionado y el bloqueo en el layout; la comprobación de cookies del catálogo es pequeña. |
| HU-024 | 8 | 5 | Acceso, rectificación y baja con anonimización que toca varias colecciones; decisión D8 abierta y revisión legal pendiente. |
| HU-025 | 5 | 5 | Cuatro cambios independientes y pequeños (secreto obligatorio, límite de intentos con almacenamiento propio, cabeceras de seguridad y CI bloqueante); el riesgo está en la CSP con el visor. |

**Subtareas de cada historia** (igual que HU-001 a HU-015): T1 RED, T2 GREEN, T3 REFACTOR, T4 VALIDACIÓN E INTEGRACIÓN, con el título «T1: RED - Pruebas automáticas de aceptación BDD (HU-0nn)», «T2: GREEN - Implementación funcional y persistencia (HU-0nn)», «T3: REFACTOR - Optimización, modularización y calidad (HU-0nn)» y «T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-0nn)».

### HU-016: Programar una sesión de capacitación

| Campo | Valor |
|---|---|
| Clave | CGB-81; subtareas CGB-82 a CGB-85 |
| Tipo · Épica · Componentes | Tarea · ninguna · ninguno |
| Prioridad · MoSCoW · SP | High · Must · 5 |
| Etiquetas | `hu-016`, `propuesta`, `enunciado`, `ag-c01` |
| Sprint · Responsable | Sprint 3: Supervisión, sesiones y privacidad (id 3); futuro, sin fechas · Domingo De Guzmán Quispe Mamani |
| Impacto | AG-C01.01 |
| Vínculos | bloquea a HU-017 (CGB-86); bloquea a HU-018 (CGB-91); bloquea a HU-021 (CGB-106); bloquea a HU-022 (CGB-111) |
| Decisión del PO | D1 (ampliar alcance), D6 (¿solo capacitaciones INTERNO?). |

**Descripción en Jira:**

> ## Historia de usuario
>
> Como Administrador, quiero programar una sesión de una capacitación interna publicada con fecha, hora de inicio y de fin, modalidad (presencial o virtual), lugar o enlace y cupo, para planificar la oferta formativa y saber cuántas personas caben.
>
> **Impacto AG-C01 esperado (hipótesis, por validar):** AG-C01.01 (hipótesis por validar): ordenar la oferta formativa y evitar sesiones sin cupo o sin lugar.
>
> ## Necesidad y evidencia
>
> Función de referencia del enunciado IF614 (gestión de capacitaciones: programar con fecha, horario y cupo). Hoy el sistema solo guarda el contenido (slides); no hay fecha, lugar ni cupo. No proviene de conversatorios con usuarios: es una hipótesis por validar.
>
> ## Criterios de aceptación
>
> 1. **Crear:** dado una capacitación PUBLICADA de ámbito INTERNO (supuesto, decisión D6), cuando el administrador registra fecha futura, hora de inicio y de fin (el fin posterior al inicio), modalidad, lugar (presencial) o enlace https (virtual) y un cupo entero ≥ 1, entonces la sesión queda PROGRAMADA y aparece en el listado ordenada por fecha. Las horas se interpretan en America/Lima.
> 2. **Validación:** dado fecha pasada, fin ≤ inicio, cupo < 1, presencial sin lugar o virtual sin enlace https válido, cuando envía el formulario, entonces la API responde 400, nombra cada campo con error y no crea nada.
> 3. **Editar:** dado una sesión con inscritos, cuando el administrador cambia fecha, hora, lugar o enlace, entonces se guarda y el valor anterior queda en el historial de la sesión; si reduce el cupo por debajo de los inscritos activos, entonces se rechaza. El aviso a los inscritos es de HU-021.
> 4. **Cancelar:** dado una sesión PROGRAMADA, cuando el administrador la cancela indicando el motivo, entonces pasa a CANCELADA, conserva sus datos e historial, deja de admitir inscripciones y no puede borrarse si tuvo inscripciones.
> 5. **Permisos:** dado una persona sin sesión o un colaborador, cuando intenta crear, editar o cancelar una sesión, entonces recibe 401 o 403 y no se modifica nada.
>
> ## Requisitos no funcionales aplicables
>
> RNF-001, RNF-002, RNF-005, RNF-008, RNF-009 (se administra sin tocar código), RNF-010 (historial; sin borrado con inscripciones). RNF-003 es global. (propuesta; se confirma al refinar, como la matriz de docs/REQUISITOS_APLICADOS.md).
>
> ## Dependencias y riesgo
>
> * bloquea a HU-017
> * bloquea a HU-018
> * bloquea a HU-021
> * bloquea a HU-022
> * Riesgo: R14 (alcance mayor que el tiempo), R12 (requisito sin validar).
> * Decisión del PO pendiente: D1 (ampliar alcance), D6 (¿solo capacitaciones INTERNO?).
>
> ## Prioridad
>
> **High** (MoSCoW: Must). Propuesta; confirmar con el Product Owner durante el refinamiento.
>
> ## Nota técnica
>
> Nombre del modelo: `SesionCapacitacion`. El modelo `Sesion` ya existe y es la sesión de inicio de sesión (JWT); reutilizar ese nombre mezclaría ambos conceptos en código y en la interfaz.
>
> ## Tareas técnicas
>
> * **T1: RED - Pruebas automáticas de aceptación BDD (HU-016):** pruebas por criterio, casos límite, errores, permisos y aislamiento entre cuentas.
> * **T2: GREEN - Implementación funcional y persistencia (HU-016):** servicio, repositorio, endpoint y modelo de datos mínimos para pasar T1.
> * **T3: REFACTOR - Optimización, modularización y calidad (HU-016):** capas n→n-1, controlador delgado, sin HTTP en el modelo, interfaz accesible y responsive.
> * **T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-016):** evidencia por criterio, npm test/lint/tsc/build, PR hacia main, revisión por otra persona.
>
> ## DoD
>
> Verificar cada criterio con evidencia; ejecutar `npm test`, `npm run lint` y `tsc` (y `npm run build` si toca rutas, configuración o dependencias); comprobar los RNF declarados; obtener aprobación de una persona distinta del autor; integrar en `main` con Squash and merge; enlazar Jira, PR y commit (docs/definition-of-done.md).
>
> **Estado: propuesta del equipo, no aprobada por el Product Owner.** El sprint y el responsable asignados en Jira son una propuesta, sin fechas; los confirma el PO. Los puntos son una estimación inicial que se confirma con Planning Poker.

### HU-017: Inscribir colaboradores en una sesión

| Campo | Valor |
|---|---|
| Clave | CGB-86; subtareas CGB-87 a CGB-90 |
| Tipo · Épica · Componentes | Tarea · ninguna · ninguno |
| Prioridad · MoSCoW · SP | High · Must · 5 |
| Etiquetas | `hu-017`, `propuesta`, `enunciado`, `ag-c01` |
| Sprint · Responsable | Sprint 4: Inscripción, asistencia y derechos de datos (id 34); futuro, sin fechas · Ronaldo Ticona Jancco |
| Impacto | AG-C01.01, AG-C01.02 |
| Vínculos | bloqueada por HU-016 (CGB-81); bloqueada por HU-009 (CGB-41); bloquea a HU-019 (CGB-96); bloquea a HU-021 (CGB-106); bloquea a HU-022 (CGB-111) |
| Decisión del PO | D1. |

**Descripción en Jira:**

> ## Historia de usuario
>
> Como Administrador, quiero inscribir a un colaborador activo en una sesión con cupo y cancelar su inscripción, para asegurar su participación sin superar el cupo.
>
> **Impacto AG-C01 esperado (hipótesis, por validar):** AG-C01.01 (hipótesis por validar): participación planificada. AG-C01.02: la lista de inscritos contiene datos personales y solo la ve quien debe.
>
> ## Necesidad y evidencia
>
> Función de referencia del enunciado IF614 (gestión de participantes: registrar e inscribir). HU-009 registra colaboradores; falta vincularlos a una sesión. Hipótesis por validar.
>
> ## Criterios de aceptación
>
> 1. **Inscribir:** dado una sesión PROGRAMADA con cupo libre y un colaborador activo, cuando el administrador lo inscribe, entonces la inscripción queda ACTIVA y los cupos libres disminuyen en 1.
> 2. **Cupo atómico:** dado que el cupo está lleno, entonces se rechaza con 409; dado una sola plaza libre y dos solicitudes simultáneas, entonces solo una se acepta y los inscritos activos nunca superan el cupo (prueba concurrente).
> 3. **Sin duplicados:** dado un colaborador ya inscrito en la sesión, cuando se intenta inscribirlo otra vez, entonces se rechaza y no se crea un segundo registro; si su inscripción estaba CANCELADA, se reactiva la misma.
> 4. **Cancelar:** dado una inscripción ACTIVA en una sesión que aún no empezó, cuando el administrador la cancela, entonces queda CANCELADA con fecha y quién la canceló, y el cupo se libera; si la sesión ya empezó, se rechaza.
> 5. **Estados no inscribibles:** dado una sesión CANCELADA o ya iniciada, o un colaborador inactivo o inexistente, entonces la inscripción se rechaza con el motivo.
> 6. **Privacidad:** dado la lista de inscritos (nombre y correo), entonces solo la ve el administrador; un colaborador o una persona sin sesión recibe 403 o 401. (El acceso del capacitador es de HU-018.)
>
> ## Requisitos no funcionales aplicables
>
> RNF-001, RNF-002, RNF-005, RNF-007 (la lista muestra solo nombre y correo), RNF-008, RNF-010 (cupo e historial). (propuesta; se confirma al refinar, como la matriz de docs/REQUISITOS_APLICADOS.md).
>
> ## Dependencias y riesgo
>
> * está bloqueada por HU-016
> * está bloqueada por HU-009 (CGB-41)
> * bloquea a HU-019
> * bloquea a HU-021
> * bloquea a HU-022
> * Riesgo: R07 (permisos), R14.
> * Decisión del PO pendiente: D1.
>
> ## Prioridad
>
> **High** (MoSCoW: Must). Propuesta; confirmar con el Product Owner durante el refinamiento.
>
> ## Nota técnica
>
> La confirmación por correo de la inscripción se movió a HU-021: HU-017 está en el sprint anterior y no puede depender del correo, que hoy no existe en `main`.
>
> ## Tareas técnicas
>
> * **T1: RED - Pruebas automáticas de aceptación BDD (HU-017):** pruebas por criterio, casos límite, errores, permisos y aislamiento entre cuentas.
> * **T2: GREEN - Implementación funcional y persistencia (HU-017):** servicio, repositorio, endpoint y modelo de datos mínimos para pasar T1.
> * **T3: REFACTOR - Optimización, modularización y calidad (HU-017):** capas n→n-1, controlador delgado, sin HTTP en el modelo, interfaz accesible y responsive.
> * **T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-017):** evidencia por criterio, npm test/lint/tsc/build, PR hacia main, revisión por otra persona.
>
> ## DoD
>
> Verificar cada criterio con evidencia; ejecutar `npm test`, `npm run lint` y `tsc` (y `npm run build` si toca rutas, configuración o dependencias); comprobar los RNF declarados; obtener aprobación de una persona distinta del autor; integrar en `main` con Squash and merge; enlazar Jira, PR y commit (docs/definition-of-done.md).
>
> **Estado: propuesta del equipo, no aprobada por el Product Owner.** El sprint y el responsable asignados en Jira son una propuesta, sin fechas; los confirma el PO. Los puntos son una estimación inicial que se confirma con Planning Poker.

### HU-018: Registrar capacitadores y asignarlos a sesiones

| Campo | Valor |
|---|---|
| Clave | CGB-91; subtareas CGB-92 a CGB-95 |
| Tipo · Épica · Componentes | Tarea · ninguna · ninguno |
| Prioridad · MoSCoW · SP | High · Must · 5 (borrador: 3) |
| Etiquetas | `hu-018`, `propuesta`, `enunciado`, `ag-c01` |
| Sprint · Responsable | Sprint 4: Inscripción, asistencia y derechos de datos (id 34); futuro, sin fechas · 164563 |
| Impacto | AG-C01.01, AG-C01.02 |
| Vínculos | bloqueada por HU-016 (CGB-81); bloquea a HU-019 (CGB-96) |
| Decisión del PO | D2 (¿se crea el rol Capacitador?). Alternativa si no: el capacitador es un registro sin cuenta (nombre, correo, especialidad) y el administrador marca la asistencia; HU-018 baja a 3 SP y HU-019 cambia de actor. |

**Descripción en Jira:**

> ## Historia de usuario
>
> Como Administrador, quiero asignar el rol Capacitador a una cuenta activa y designarla responsable de una sesión, para que cada sesión tenga un responsable que vea a sus inscritos y registre la asistencia.
>
> **Impacto AG-C01 esperado (hipótesis, por validar):** AG-C01.02: mínimo privilegio; el capacitador solo ve lo de sus sesiones. AG-C01.01 (hipótesis por validar): responsabilidad clara por sesión.
>
> ## Necesidad y evidencia
>
> Función de referencia del enunciado IF614 (gestión de capacitadores: registrar y asignar). Hoy solo existen los roles ADMINISTRADOR y COLABORADOR. Hipótesis por validar.
>
> ## Criterios de aceptación
>
> 1. **Asignar el rol:** dado una cuenta activa, cuando el administrador le asigna el rol Capacitador, entonces conserva su acceso a Mi Onboarding como colaborador y obtiene acceso a «Mis sesiones».
> 2. **Asignar a una sesión:** dado una sesión PROGRAMADA y un capacitador, cuando se asigna, entonces la sesión muestra a su responsable; dado que el capacitador ya tiene otra sesión PROGRAMADA que se solapa en horario, entonces se rechaza con 409 e indica la sesión en conflicto.
> 3. **Alcance:** dado un capacitador, cuando abre «Mis sesiones», entonces ve solo las sesiones que se le asignaron y a sus inscritos (nombre y correo); cuando consulta otra sesión, entonces recibe 403.
> 4. **Mínimo privilegio:** dado un capacitador, cuando intenta crear, editar o publicar capacitaciones, programar sesiones, inscribir o entrar a /admin, entonces recibe 403 en cada ruta de administración.
> 5. **Sin regresión:** dado el conjunto de pruebas de acceso existente (HU-001), cuando se agrega el rol, entonces siguen pasando y un colaborador o un administrador sin el rol se comportan igual que hoy.
>
> ## Requisitos no funcionales aplicables
>
> RNF-001, RNF-002, RNF-005 (acceso por rol), RNF-007 (datos mínimos del capacitador), RNF-008, RNF-010 (conflicto de horario). (propuesta; se confirma al refinar, como la matriz de docs/REQUISITOS_APLICADOS.md).
>
> ## Dependencias y riesgo
>
> * está bloqueada por HU-016
> * bloquea a HU-019
> * Riesgo: R07 (permisos mal aplicados), R03.
> * Decisión del PO pendiente: D2 (¿se crea el rol Capacitador?). Alternativa si no: el capacitador es un registro sin cuenta (nombre, correo, especialidad) y el administrador marca la asistencia; HU-018 baja a 3 SP y HU-019 cambia de actor.
>
> ## Prioridad
>
> **High** (MoSCoW: Must). Propuesta; confirmar con el Product Owner durante el refinamiento.
>
> ## Nota técnica
>
> El rol hoy es una cadena única (`User.role`) y la lista de roles válidos está repetida en `src/lib/autenticacion.ts` (autenticar, verificarToken, resolverSesion) y en `destinoPorRol`. Agregar el rol toca ese núcleo sin cambiar la historia HU-001; por eso se estima en 5 SP y se exige el criterio «Sin regresión».
>
> ## Tareas técnicas
>
> * **T1: RED - Pruebas automáticas de aceptación BDD (HU-018):** pruebas por criterio, casos límite, errores, permisos y aislamiento entre cuentas.
> * **T2: GREEN - Implementación funcional y persistencia (HU-018):** servicio, repositorio, endpoint y modelo de datos mínimos para pasar T1.
> * **T3: REFACTOR - Optimización, modularización y calidad (HU-018):** capas n→n-1, controlador delgado, sin HTTP en el modelo, interfaz accesible y responsive.
> * **T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-018):** evidencia por criterio, npm test/lint/tsc/build, PR hacia main, revisión por otra persona.
>
> ## DoD
>
> Verificar cada criterio con evidencia; ejecutar `npm test`, `npm run lint` y `tsc` (y `npm run build` si toca rutas, configuración o dependencias); comprobar los RNF declarados; obtener aprobación de una persona distinta del autor; integrar en `main` con Squash and merge; enlazar Jira, PR y commit (docs/definition-of-done.md).
>
> **Estado: propuesta del equipo, no aprobada por el Product Owner.** El sprint y el responsable asignados en Jira son una propuesta, sin fechas; los confirma el PO. Los puntos son una estimación inicial que se confirma con Planning Poker.

### HU-019: Registrar y consultar la asistencia

| Campo | Valor |
|---|---|
| Clave | CGB-96; subtareas CGB-97 a CGB-100 |
| Tipo · Épica · Componentes | Tarea · ninguna · ninguno |
| Prioridad · MoSCoW · SP | High · Must · 3 (borrador: 5) |
| Etiquetas | `hu-019`, `propuesta`, `enunciado`, `ag-c01` |
| Sprint · Responsable | Sprint 4: Inscripción, asistencia y derechos de datos (id 34); futuro, sin fechas · Héctor Barazorda Cuellar |
| Impacto | AG-C01.01, AG-C01.02 |
| Vínculos | bloqueada por HU-017 (CGB-86); bloqueada por HU-018 (CGB-91); bloquea a HU-020 (CGB-101); bloquea a HU-022 (CGB-111) |
| Decisión del PO | D1, D2 (si no hay rol Capacitador, el actor pasa a ser el administrador). |

**Descripción en Jira:**

> ## Historia de usuario
>
> Como Capacitador de una sesión, quiero marcar la asistencia de los inscritos, para llevar el control de participación; el colaborador consulta la suya y el administrador ve el resumen por sesión.
>
> **Impacto AG-C01 esperado (hipótesis, por validar):** AG-C01.02: la asistencia es un dato personal que podría usarse para evaluar o sancionar (R16); se limita quién la ve. AG-C01.01 (hipótesis por validar): control de participación.
>
> ## Necesidad y evidencia
>
> Función de referencia del enunciado IF614 (control de asistencia: registrar y consultar). No existe hoy. Hipótesis por validar.
>
> ## Criterios de aceptación
>
> 1. **Marcar:** dado una sesión cuyo inicio ya ocurrió y un inscrito ACTIVO, cuando el capacitador asignado marca PRESENTE, AUSENTE o JUSTIFICADO, entonces se guarda con fecha y hora y con quién lo registró; si la sesión aún no empezó, se rechaza.
> 2. **Corregir:** dado una asistencia ya marcada, cuando se corrige, entonces rige el valor nuevo y el anterior se conserva en el historial con fecha y autor.
> 3. **Alcance:** dado otro capacitador, un colaborador o una persona sin sesión, cuando intenta marcar la asistencia de esa sesión, entonces recibe 403 o 401; solo pueden marcarse personas inscritas en esa sesión.
> 4. **Consulta propia:** dado un colaborador, cuando abre «Mi asistencia», entonces ve solo sus sesiones con su estado de asistencia y nunca las de otra persona.
> 5. **Resumen:** dado una sesión, cuando el administrador la consulta, entonces ve presentes, ausentes, justificados y el porcentaje de asistencia = presentes ÷ inscritos activos × 100, redondeado al entero; sin inscritos muestra 0 % y la fórmula es visible.
>
> ## Requisitos no funcionales aplicables
>
> RNF-001, RNF-002, RNF-005, RNF-007, RNF-008, RNF-010 (historial de correcciones). (propuesta; se confirma al refinar, como la matriz de docs/REQUISITOS_APLICADOS.md).
>
> ## Dependencias y riesgo
>
> * está bloqueada por HU-017
> * está bloqueada por HU-018
> * bloquea a HU-020
> * bloquea a HU-022
> * Riesgo: R07, R16 (uso del dato en contra de la persona).
> * Decisión del PO pendiente: D1, D2 (si no hay rol Capacitador, el actor pasa a ser el administrador).
>
> ## Prioridad
>
> **High** (MoSCoW: Must). Propuesta; confirmar con el Product Owner durante el refinamiento.
>
> ## Nota técnica
>
> Tres actores en una historia: el capacitador marca; el colaborador y el administrador solo consultan. Si el refinamiento la juzga grande, separar «consulta» (CA 4 y 5) en otra historia.
>
> ## Tareas técnicas
>
> * **T1: RED - Pruebas automáticas de aceptación BDD (HU-019):** pruebas por criterio, casos límite, errores, permisos y aislamiento entre cuentas.
> * **T2: GREEN - Implementación funcional y persistencia (HU-019):** servicio, repositorio, endpoint y modelo de datos mínimos para pasar T1.
> * **T3: REFACTOR - Optimización, modularización y calidad (HU-019):** capas n→n-1, controlador delgado, sin HTTP en el modelo, interfaz accesible y responsive.
> * **T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-019):** evidencia por criterio, npm test/lint/tsc/build, PR hacia main, revisión por otra persona.
>
> ## DoD
>
> Verificar cada criterio con evidencia; ejecutar `npm test`, `npm run lint` y `tsc` (y `npm run build` si toca rutas, configuración o dependencias); comprobar los RNF declarados; obtener aprobación de una persona distinta del autor; integrar en `main` con Squash and merge; enlazar Jira, PR y commit (docs/definition-of-done.md).
>
> **Estado: propuesta del equipo, no aprobada por el Product Owner.** El sprint y el responsable asignados en Jira son una propuesta, sin fechas; los confirma el PO. Los puntos son una estimación inicial que se confirma con Planning Poker.

### HU-020: Descargar un certificado interno de participación

| Campo | Valor |
|---|---|
| Clave | CGB-101; subtareas CGB-102 a CGB-105 |
| Tipo · Épica · Componentes | Tarea · ninguna · ninguno |
| Prioridad · MoSCoW · SP | Medium · Should · 8 (borrador: 3) |
| Etiquetas | `hu-020`, `propuesta`, `enunciado`, `ag-c01` |
| Sprint · Responsable | Backlog (sin sprint) · Héctor Barazorda Cuellar |
| Impacto | AG-C01.01, AG-C01.03 |
| Vínculos | bloqueada por HU-019 (CGB-96); bloqueada por HU-014 (CGB-66); relacionada con HU-024 (CGB-121); relacionada con HU-025 (CGB-126) |
| Decisión del PO | D1, D3 (condición del certificado y aceptar que es interno). |

**Descripción en Jira:**

> ## Historia de usuario
>
> Como Colaborador, quiero descargar un certificado interno que acredite mi participación en una sesión o la aprobación de un microtest, para poder demostrarlo ante la institución.
>
> **Impacto AG-C01 esperado (hipótesis, por validar):** AG-C01.01 (hipótesis por validar): reconocer el esfuerzo del personal. AG-C01.03: el documento no debe parecer un título oficial.
>
> ## Necesidad y evidencia
>
> Función de referencia del enunciado IF614 (certificados: generar y descargar). Conflicto de alcance: el informe (§3.2) excluía los certificados académicos oficiales y HU-011 CA-05 (Jira) dice que los certificados están excluidos del MVP. Esta historia solo existe si el PO amplía el alcance (D1) y define la condición (D3). Hipótesis por validar.
>
> ## Criterios de aceptación
>
> 1. **Condición y descarga:** dado que el colaborador cumple la condición que defina el PO (propuesta: asistencia PRESENTE en la sesión o microtest aprobado en esa capacitación), cuando solicita su certificado, entonces descarga un PDF con su nombre, la capacitación, la fecha y un código de verificación.
> 2. **Sin derecho:** dado que no cumple la condición, entonces se rechaza con el motivo y no se crea ningún registro; un colaborador no puede descargar el certificado de otra persona.
> 3. **Código:** dado un certificado emitido, entonces su código es aleatorio y no secuencial, con al menos 128 bits de entropía, y repetir la solicitud devuelve el mismo código (un certificado por colaborador y capacitación o sesión).
> 4. **Verificación pública:** dado el código, cuando se consulta en la página pública, entonces solo confirma que existe, la capacitación y la fecha de emisión, sin nombre, correo ni otro dato personal; un código inexistente da un mensaje genérico y la consulta tiene límite de frecuencia.
> 5. **Naturaleza del documento:** dado el PDF, entonces declara «Certificado interno de CGB Academy; no es un título ni una certificación oficial».
> 6. **Datos anonimizados:** dado un colaborador anonimizado (HU-024), entonces su certificado ya no puede generarse con su nombre y la verificación sigue sin mostrar datos personales.
>
> ## Requisitos no funcionales aplicables
>
> RNF-001, RNF-002, RNF-004 (PDF ligero), RNF-005, RNF-007 (el código y la página pública no llevan datos personales), RNF-008, RNF-010 (código único). (propuesta; se confirma al refinar, como la matriz de docs/REQUISITOS_APLICADOS.md).
>
> ## Dependencias y riesgo
>
> * está bloqueada por HU-019
> * está bloqueada por HU-014 (CGB-66)
> * se relaciona con HU-024
> * se relaciona con HU-025
> * Riesgo: R12 (que se confunda con un título oficial), R15.
> * Decisión del PO pendiente: D1, D3 (condición del certificado y aceptar que es interno).
>
> ## Prioridad
>
> **Medium** (MoSCoW: Should). Propuesta; confirmar con el Product Owner durante el refinamiento.
>
> ## Nota técnica
>
> No hay biblioteca de PDF en `package.json`: agregar una dependencia exige `npm audit` sin altas ni críticas (GC-21). Las dependencias de HU-019 y HU-014 dependen de la condición que elija el PO; mientras D3 siga abierta, el criterio 1 no se puede comprobar y la historia no cumple la Definition of Ready.
>
> ## Tareas técnicas
>
> * **T1: RED - Pruebas automáticas de aceptación BDD (HU-020):** pruebas por criterio, casos límite, errores, permisos y aislamiento entre cuentas.
> * **T2: GREEN - Implementación funcional y persistencia (HU-020):** servicio, repositorio, endpoint y modelo de datos mínimos para pasar T1.
> * **T3: REFACTOR - Optimización, modularización y calidad (HU-020):** capas n→n-1, controlador delgado, sin HTTP en el modelo, interfaz accesible y responsive.
> * **T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-020):** evidencia por criterio, npm test/lint/tsc/build, PR hacia main, revisión por otra persona.
>
> ## DoD
>
> Verificar cada criterio con evidencia; ejecutar `npm test`, `npm run lint` y `tsc` (y `npm run build` si toca rutas, configuración o dependencias); comprobar los RNF declarados; obtener aprobación de una persona distinta del autor; integrar en `main` con Squash and merge; enlazar Jira, PR y commit (docs/definition-of-done.md).
>
> **Estado: propuesta del equipo, no aprobada por el Product Owner.** El sprint y el responsable asignados en Jira son una propuesta, sin fechas; los confirma el PO. Los puntos son una estimación inicial que se confirma con Planning Poker.

### HU-021: Recibir confirmación, recordatorios y avisos de cambio de sesión

| Campo | Valor |
|---|---|
| Clave | CGB-106; subtareas CGB-107 a CGB-110 |
| Tipo · Épica · Componentes | Tarea · ninguna · ninguno |
| Prioridad · MoSCoW · SP | Medium · Should · 13 (borrador: 5) |
| Etiquetas | `hu-021`, `propuesta`, `enunciado`, `ag-c01` |
| Sprint · Responsable | Backlog (sin sprint) · Domingo De Guzmán Quispe Mamani |
| Impacto | AG-C01.01, AG-C01.02 |
| Vínculos | bloqueada por HU-016 (CGB-81); bloqueada por HU-017 (CGB-86); bloqueada por HU-010 (CGB-46) |
| Decisión del PO | D1, D7 (proveedor de correo y valor de N). |

**Descripción en Jira:**

> ## Historia de usuario
>
> Como Colaborador inscrito, quiero recibir confirmación de mi inscripción, un recordatorio antes de la sesión y un aviso si cambia o se cancela, para no perderme la sesión.
>
> **Impacto AG-C01 esperado (hipótesis, por validar):** AG-C01.01 (hipótesis por validar): menos ausencias por olvido. AG-C01.02: el correo lleva solo lo necesario.
>
> ## Necesidad y evidencia
>
> Función de referencia del enunciado IF614 (notificaciones: recordatorios y avisos). Hoy no existe envío de correo en `main`: lo introduce HU-010 (PR #11, con cambios solicitados). Hipótesis por validar.
>
> ## Criterios de aceptación
>
> 1. **Confirmación:** dado una inscripción nueva, cuando se registra, entonces el colaborador recibe un correo con la capacitación, la fecha, la hora y el lugar o enlace.
> 2. **Recordatorio:** dado una sesión PROGRAMADA que empieza dentro de N horas (propuesta 24 h, decisión D7), cuando corre la tarea programada, entonces cada inscrito ACTIVO recibe un solo recordatorio; si la tarea corre dos veces, no se envía un segundo.
> 3. **Cambio o cancelación:** dado una sesión con inscritos, cuando cambian la fecha, la hora, el lugar o el enlace, o se cancela, entonces cada inscrito recibe un aviso con el dato anterior y el nuevo, o con el motivo de la cancelación.
> 4. **Fallo de envío:** dado que el envío falla, entonces se reintenta hasta 3 veces con espera creciente y el fallo queda registrado sin datos personales; la operación que lo originó (inscribir, editar, cancelar) no se bloquea ni se revierte.
> 5. **Privacidad y baja:** dado un correo de la plataforma, entonces contiene solo lo necesario para asistir; las credenciales del servicio de correo viven solo en variables de entorno; y el colaborador puede desactivar los recordatorios (no los avisos de cambio ni de cancelación), tras lo cual deja de recibirlos.
>
> ## Requisitos no funcionales aplicables
>
> RNF-001 (correo legible en móvil), RNF-002, RNF-005, RNF-006 (credenciales del correo fuera del código), RNF-007, RNF-010 (sin duplicados), RNF-003 (la tarea programada necesita un proceso vivo). (propuesta; se confirma al refinar, como la matriz de docs/REQUISITOS_APLICADOS.md).
>
> ## Dependencias y riesgo
>
> * está bloqueada por HU-016
> * está bloqueada por HU-017
> * está bloqueada por HU-010 (CGB-46)
> * Riesgo: R10 (VPS), R09, dependencia del proveedor de correo (ARQ-11).
> * Decisión del PO pendiente: D1, D7 (proveedor de correo y valor de N).
>
> ## Prioridad
>
> **Medium** (MoSCoW: Should). Propuesta; confirmar con el Product Owner durante el refinamiento.
>
> ## Nota técnica
>
> Estimación provisional de 13 SP, sin Planning Poker: es la más grande (adaptador de correo, tarea programada inexistente hoy, reintentos, idempotencia y baja) y la que más probablemente no entre en un sprint. Se recomienda dividirla; si el refinamiento lo confirma, dividir en «avisos inmediatos» (criterios 1, 3, 4) y «recordatorio programado con baja» (criterios 2 y 5). Requiere un adaptador de correo (DIS-01) y una tarea programada; el despliegue en Dokploy mantiene un proceso vivo, pero no hay ningún mecanismo de tareas hoy.
>
> ## Tareas técnicas
>
> * **T1: RED - Pruebas automáticas de aceptación BDD (HU-021):** pruebas por criterio, casos límite, errores, permisos y aislamiento entre cuentas.
> * **T2: GREEN - Implementación funcional y persistencia (HU-021):** servicio, repositorio, endpoint y modelo de datos mínimos para pasar T1.
> * **T3: REFACTOR - Optimización, modularización y calidad (HU-021):** capas n→n-1, controlador delgado, sin HTTP en el modelo, interfaz accesible y responsive.
> * **T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-021):** evidencia por criterio, npm test/lint/tsc/build, PR hacia main, revisión por otra persona.
>
> ## DoD
>
> Verificar cada criterio con evidencia; ejecutar `npm test`, `npm run lint` y `tsc` (y `npm run build` si toca rutas, configuración o dependencias); comprobar los RNF declarados; obtener aprobación de una persona distinta del autor; integrar en `main` con Squash and merge; enlazar Jira, PR y commit (docs/definition-of-done.md).
>
> **Estado: propuesta del equipo, no aprobada por el Product Owner.** El sprint y el responsable asignados en Jira son una propuesta, sin fechas; los confirma el PO. Los puntos son una estimación inicial que se confirma con Planning Poker.

### HU-022: Consultar estadísticas de sesiones, inscripción y asistencia

| Campo | Valor |
|---|---|
| Clave | CGB-111; subtareas CGB-112 a CGB-115 |
| Tipo · Épica · Componentes | Tarea · ninguna · ninguno |
| Prioridad · MoSCoW · SP | Medium · Should · 5 |
| Etiquetas | `hu-022`, `propuesta`, `enunciado`, `ag-c01` |
| Sprint · Responsable | Backlog (sin sprint) · Ronaldo Ticona Jancco |
| Impacto | AG-C01.01, AG-C01.02 |
| Vínculos | bloqueada por HU-015 (CGB-71); bloqueada por HU-017 (CGB-86); bloqueada por HU-019 (CGB-96); bloqueada por HU-014 (CGB-66); bloqueada por HU-016 (CGB-81) |
| Decisión del PO | D1. Opcional: ocultar grupos con menos de cinco personas; se retiró del borrador porque el administrador ya ve el detalle individual en HU-015 CA-03 y no existe otro rol que lo necesite. |

**Descripción en Jira:**

> ## Historia de usuario
>
> Como Administrador, quiero un panel con las sesiones, los inscritos, la asistencia y la aprobación por capacitación y por unidad, y poder exportarlo a CSV, para decidir con datos.
>
> **Impacto AG-C01 esperado (hipótesis, por validar):** AG-C01.01 (hipótesis por validar): decisiones con datos. AG-C01.02: solo agregados, sin datos personales de inscritos.
>
> ## Necesidad y evidencia
>
> Función de referencia del enunciado IF614 (reportes: capacitaciones, participantes y asistencia). Complementa HU-015 (avance de colaboradores en la ruta de onboarding): HU-022 cubre las sesiones; no repite el reporte de avance, los filtros ni el exportador de HU-015 CA-04. Hipótesis por validar.
>
> ## Criterios de aceptación
>
> 1. **Indicadores:** dado un rango de fechas (America/Lima), cuando el administrador abre el panel, entonces ve por capacitación y por unidad: sesiones programadas, realizadas y canceladas, inscritos, porcentaje de asistencia y porcentaje de aprobación del microtest.
> 2. **Fórmulas y corte:** dado cada indicador, entonces muestra su fórmula y la fecha y hora de corte; dado un grupo sin inscritos, entonces muestra «sin datos» y nunca NaN ni una división por cero.
> 3. **Coherencia:** dado datos de prueba conocidos de inscripciones (HU-017), asistencia (HU-019) e intentos (HU-014), entonces los totales del panel coinciden con ellos.
> 4. **Exportar:** dado el panel, cuando el administrador exporta, entonces obtiene un CSV con las mismas filas y rango que ve, generado por el mismo exportador de HU-015, y toda celda que empiece por =, +, - o @ se neutraliza para que una hoja de cálculo no la ejecute como fórmula.
> 5. **Permisos y minimización:** dado un capacitador, un colaborador o una persona sin sesión, entonces recibe 403 o 401; el panel y el CSV no incluyen DNI, contraseña ni listas con nombres de inscritos.
>
> ## Requisitos no funcionales aplicables
>
> RNF-001, RNF-002, RNF-004 (consulta agregada; comprobar el tiempo con datos reales), RNF-005, RNF-007, RNF-008, RNF-010. (propuesta; se confirma al refinar, como la matriz de docs/REQUISITOS_APLICADOS.md).
>
> ## Dependencias y riesgo
>
> * está bloqueada por HU-015 (CGB-71)
> * está bloqueada por HU-017
> * está bloqueada por HU-019
> * está bloqueada por HU-014 (CGB-66)
> * está bloqueada por HU-016
> * Riesgo: R16 (uso del progreso para evaluar o sancionar), R07.
> * Decisión del PO pendiente: D1. Opcional: ocultar grupos con menos de cinco personas; se retiró del borrador porque el administrador ya ve el detalle individual en HU-015 CA-03 y no existe otro rol que lo necesite.
>
> ## Prioridad
>
> **Medium** (MoSCoW: Should). Propuesta; confirmar con el Product Owner durante el refinamiento.
>
> ## Nota técnica
>
> Depende de HU-015, que hoy está en «Tareas por hacer» y sin código. HU-015 nombra al «Jefe de Área», un actor que no es parte de los roles acordados (REQUISITOS_APLICADOS §4, conflicto 7).
>
> ## Tareas técnicas
>
> * **T1: RED - Pruebas automáticas de aceptación BDD (HU-022):** pruebas por criterio, casos límite, errores, permisos y aislamiento entre cuentas.
> * **T2: GREEN - Implementación funcional y persistencia (HU-022):** servicio, repositorio, endpoint y modelo de datos mínimos para pasar T1.
> * **T3: REFACTOR - Optimización, modularización y calidad (HU-022):** capas n→n-1, controlador delgado, sin HTTP en el modelo, interfaz accesible y responsive.
> * **T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-022):** evidencia por criterio, npm test/lint/tsc/build, PR hacia main, revisión por otra persona.
>
> ## DoD
>
> Verificar cada criterio con evidencia; ejecutar `npm test`, `npm run lint` y `tsc` (y `npm run build` si toca rutas, configuración o dependencias); comprobar los RNF declarados; obtener aprobación de una persona distinta del autor; integrar en `main` con Squash and merge; enlazar Jira, PR y commit (docs/definition-of-done.md).
>
> **Estado: propuesta del equipo, no aprobada por el Product Owner.** El sprint y el responsable asignados en Jira son una propuesta, sin fechas; los confirma el PO. Los puntos son una estimación inicial que se confirma con Planning Poker.

### HU-023: Aceptar el aviso de privacidad

| Campo | Valor |
|---|---|
| Clave | CGB-116; subtareas CGB-117 a CGB-120 |
| Tipo · Épica · Componentes | Tarea · ninguna · ninguno |
| Prioridad · MoSCoW · SP | High · Must · 3 (borrador: 5) |
| Etiquetas | `hu-023`, `propuesta`, `ag-c01`, `etica-legal` |
| Sprint · Responsable | Sprint 3: Supervisión, sesiones y privacidad (id 3); futuro, sin fechas · Héctor Barazorda Cuellar |
| Impacto | AG-C01.02, AG-C01.03 |
| Vínculos | relacionada con HU-024 (CGB-121) |
| Decisión del PO | D4 (titular del banco de datos, contacto, plazos, revisión legal del texto). |

**Descripción en Jira:**

> ## Historia de usuario
>
> Como usuario interno autenticado (Colaborador o Administrador), quiero leer qué datos personales trata CGB Academy, para qué, quién los ve y por cuánto tiempo, y aceptarlo, para decidir con información y que quede constancia.
>
> **Impacto AG-C01 esperado (hipótesis, por validar):** AG-C01.02 y AG-C01.03: transparencia y consentimiento sobre datos personales (riesgo R15, nivel Alto en el informe).
>
> ## Necesidad y evidencia
>
> Riesgo R15 del informe (tratamiento de datos sin consentimiento claro, Ley N.º 29733). El sistema ya guarda nombre, correo y avance, y no informa nada de eso. No hay entrevista que lo respalde: es una necesidad ética y legal, no de usuario. Norma de referencia: Ley N.º 29733 y su reglamento (verificar el decreto vigente; no es asesoría jurídica).
>
> ## Criterios de aceptación
>
> 1. **Acceso condicionado:** dado un usuario que inició sesión y no aceptó la versión vigente del aviso, cuando abre cualquier ruta privada (/admin, /colaborador o una API privada), entonces ve la pantalla del aviso (o recibe 403 en la API) y no accede a nada más hasta aceptar.
> 2. **Contenido:** dado el aviso, entonces muestra los datos que se tratan (nombre, correo, puesto, avance, intentos de microtest y, si HU-009 lo conserva, DNI), la finalidad, quién accede, el plazo de conservación, los derechos y cómo ejercerlos (HU-024) y el contacto del titular, más su versión y fecha.
> 3. **Aceptar:** dado que el usuario acepta, entonces se guardan su identificador, la versión del aviso y la fecha y hora; no vuelve a verlo hasta que cambie la versión, y al subir la versión todos deben aceptar de nuevo.
> 4. **No aceptar:** dado que no acepta, entonces puede cerrar sesión pero no usar el sistema y no se guarda ninguna aceptación.
> 5. **Catálogo y navegador:** dado el catálogo público (/capacitaciones y /api/public), entonces no pide datos personales, no envía cookies (sin Set-Cookie) ni carga scripts de terceros; y el aviso informa que «Recordar mi correo en este equipo» guarda el correo en el navegador y cómo borrarlo.
>
> ## Requisitos no funcionales aplicables
>
> RNF-001, RNF-002, RNF-005, RNF-007, RNF-008. (propuesta; se confirma al refinar, como la matriz de docs/REQUISITOS_APLICADOS.md).
>
> ## Dependencias y riesgo
>
> * se relaciona con HU-024
> * Riesgo: R15.
> * Decisión del PO pendiente: D4 (titular del banco de datos, contacto, plazos, revisión legal del texto).
>
> ## Prioridad
>
> **High** (MoSCoW: Must). Propuesta; confirmar con el Product Owner durante el refinamiento.
>
> ## Nota técnica
>
> El login (HU-001) no cambia, pero la comprobación no cabe en `src/proxy.ts`: ahí solo se verifica la firma del JWT y no hay acceso a la base de datos. Debe hacerse en el layout y en la capa de permisos. El criterio 5 (sin cookies en el catálogo) no se comprobó hoy: se verifica en T1. El texto del aviso queda pendiente de revisión legal; la DoD no puede darse por cumplida sin ella.
>
> ## Tareas técnicas
>
> * **T1: RED - Pruebas automáticas de aceptación BDD (HU-023):** pruebas por criterio, casos límite, errores, permisos y aislamiento entre cuentas.
> * **T2: GREEN - Implementación funcional y persistencia (HU-023):** servicio, repositorio, endpoint y modelo de datos mínimos para pasar T1.
> * **T3: REFACTOR - Optimización, modularización y calidad (HU-023):** capas n→n-1, controlador delgado, sin HTTP en el modelo, interfaz accesible y responsive.
> * **T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-023):** evidencia por criterio, npm test/lint/tsc/build, PR hacia main, revisión por otra persona.
>
> ## DoD
>
> Verificar cada criterio con evidencia; ejecutar `npm test`, `npm run lint` y `tsc` (y `npm run build` si toca rutas, configuración o dependencias); comprobar los RNF declarados; obtener aprobación de una persona distinta del autor; integrar en `main` con Squash and merge; enlazar Jira, PR y commit (docs/definition-of-done.md).
>
> **Estado: propuesta del equipo, no aprobada por el Product Owner.** El sprint y el responsable asignados en Jira son una propuesta, sin fechas; los confirma el PO. Los puntos son una estimación inicial que se confirma con Planning Poker.

### HU-024: Ejercer mis derechos sobre mis datos y gestionar bajas

| Campo | Valor |
|---|---|
| Clave | CGB-121; subtareas CGB-122 a CGB-125 |
| Tipo · Épica · Componentes | Tarea · ninguna · ninguno |
| Prioridad · MoSCoW · SP | High · Must · 8 (borrador: 5) |
| Etiquetas | `hu-024`, `propuesta`, `ag-c01`, `etica-legal` |
| Sprint · Responsable | Sprint 4: Inscripción, asistencia y derechos de datos (id 34); futuro, sin fechas · Domingo De Guzmán Quispe Mamani |
| Impacto | AG-C01.02, AG-C01.03 |
| Vínculos | bloqueada por HU-009 (CGB-41); relacionada con HU-023 (CGB-116); relacionada con HU-020 (CGB-101) |
| Decisión del PO | D4 (plazos de atención y de conservación), D8 (anonimización manual o automática; se propone manual). |

**Descripción en Jira:**

> ## Historia de usuario
>
> Como Colaborador, quiero ver y descargar mis datos y pedir su corrección, cancelación u oposición; y como Administrador, resolver esas solicitudes y dar de baja a quien ya no pertenece a CGB Academy, para ejercer mis derechos y no guardar datos de más.
>
> **Impacto AG-C01 esperado (hipótesis, por validar):** AG-C01.02 y AG-C01.03: acceso, rectificación, cancelación y oposición sobre datos personales (riesgo R15).
>
> ## Necesidad y evidencia
>
> Riesgo R15 del informe (Ley N.º 29733: derechos de acceso, rectificación, cancelación y oposición). Hoy no hay forma de ver lo que se guarda ni de dar de baja a una persona. Es una necesidad ética y legal, no de entrevista. Norma de referencia: verificar el decreto vigente; no es asesoría jurídica.
>
> ## Criterios de aceptación
>
> 1. **Mis datos:** dado un colaborador autenticado, cuando abre «Mis datos», entonces ve y descarga en JSON todo lo que se guarda de él (nombre, correo, DNI si existe, puesto, avance, intentos de microtest, y inscripciones, asistencia y aceptaciones si existen), sin contraseña ni su hash; el endpoint no acepta un identificador, solo la sesión.
> 2. **Aislamiento:** dado dos colaboradores, cuando A intenta obtener los datos de B por cualquier ruta, entonces recibe 403 o 404 y no se filtra ningún dato.
> 3. **Solicitud:** dado un colaborador, cuando pide rectificación, cancelación u oposición con un detalle, entonces queda registrada con fecha, tipo y estado PENDIENTE y él puede ver su estado; el administrador la resuelve como ATENDIDA o RECHAZADA con motivo y queda la fecha de resolución.
> 4. **Baja:** dado un administrador, cuando desactiva a un colaborador, entonces no puede iniciar sesión, sus sesiones activas se eliminan (su cookie da 401 en la siguiente petición) y su historial se conserva; la baja se distingue de «pendiente de activación».
> 5. **Anonimización:** dado un colaborador desactivado, cuando el administrador ejecuta «Anonimizar» pasado el plazo de conservación (D4), entonces su nombre, correo y DNI se reemplazan por un identificador anónimo irreversible, no puede reactivarse y los agregados no cambian; antes del plazo se rechaza.
>
> ## Requisitos no funcionales aplicables
>
> RNF-001, RNF-002, RNF-005, RNF-007, RNF-008, RNF-010 (el historial se conserva). (propuesta; se confirma al refinar, como la matriz de docs/REQUISITOS_APLICADOS.md).
>
> ## Dependencias y riesgo
>
> * está bloqueada por HU-009 (CGB-41)
> * se relaciona con HU-023
> * se relaciona con HU-020
> * Riesgo: R15.
> * Decisión del PO pendiente: D4 (plazos de atención y de conservación), D8 (anonimización manual o automática; se propone manual).
>
> ## Prioridad
>
> **High** (MoSCoW: Must). Propuesta; confirmar con el Product Owner durante el refinamiento.
>
> ## Nota técnica
>
> Hoy `User.activo` es un booleano con valor por defecto falso, así que «pendiente de activación» y «desactivado» no se distinguen; la rama de HU-009 (PR #18) introduce un estado y debe ser la dueña del modelo (DIS-15). La desactivación ya corta el acceso en cada petición porque `resolverSesion` revisa `activo` (src/lib/autenticacion.ts:82). Se propone anonimizar con una acción del administrador y no con una tarea programada, para no depender de infraestructura que no existe. `ProgresoCapacitacion` e `IntentoEvaluacion` usan `Restrict`: por eso se anonimiza y no se borra.
>
> ## Tareas técnicas
>
> * **T1: RED - Pruebas automáticas de aceptación BDD (HU-024):** pruebas por criterio, casos límite, errores, permisos y aislamiento entre cuentas.
> * **T2: GREEN - Implementación funcional y persistencia (HU-024):** servicio, repositorio, endpoint y modelo de datos mínimos para pasar T1.
> * **T3: REFACTOR - Optimización, modularización y calidad (HU-024):** capas n→n-1, controlador delgado, sin HTTP en el modelo, interfaz accesible y responsive.
> * **T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-024):** evidencia por criterio, npm test/lint/tsc/build, PR hacia main, revisión por otra persona.
>
> ## DoD
>
> Verificar cada criterio con evidencia; ejecutar `npm test`, `npm run lint` y `tsc` (y `npm run build` si toca rutas, configuración o dependencias); comprobar los RNF declarados; obtener aprobación de una persona distinta del autor; integrar en `main` con Squash and merge; enlazar Jira, PR y commit (docs/definition-of-done.md).
>
> **Estado: propuesta del equipo, no aprobada por el Product Owner.** El sprint y el responsable asignados en Jira son una propuesta, sin fechas; los confirma el PO. Los puntos son una estimación inicial que se confirma con Planning Poker.

### HU-025: Proteger el acceso contra abuso de credenciales

| Campo | Valor |
|---|---|
| Clave | CGB-126; subtareas CGB-127 a CGB-130 |
| Tipo · Épica · Componentes | Tarea · ninguna · ninguno |
| Prioridad · MoSCoW · SP | Highest · Must · 5 |
| Etiquetas | `hu-025`, `propuesta`, `ag-c01`, `seguridad` |
| Sprint · Responsable | Sprint 3: Supervisión, sesiones y privacidad (id 3); futuro, sin fechas · 164563 |
| Impacto | AG-C01.02 |
| Vínculos | relacionada con HU-020 (CGB-101) |
| Decisión del PO | D5 (umbral, ventana y política de bloqueo). |

**Descripción en Jira:**

> ## Historia de usuario
>
> Como Administrador, quiero que el sistema resista el abuso de credenciales y no dependa de secretos escritos en el código, para proteger las cuentas internas.
>
> **Impacto AG-C01 esperado (hipótesis, por validar):** AG-C01.02: seguridad de la información y ciberseguridad.
>
> ## Necesidad y evidencia
>
> Hallazgos verificados en `main` (3c6200c, 21/12/2026): (1) `obtenerSecretoAuth()` devuelve un secreto fijo escrito en el repositorio cuando AUTH_SECRET falta o mide menos de 32 bytes (src/lib/autenticacion.ts:30-36); (2) el login no limita intentos (src/app/api/auth/login/route.ts); (3) `next.config.ts` no define cabeceras de seguridad; (4) el job «Seguridad» de CI no bloquea (.github/workflows/ci.yml:69, `|| echo`). Riesgos R06 y R08 del informe; el abuso por fuerza bruta no figura en la matriz.
>
> ## Criterios de aceptación
>
> 1. **Sin secreto de reserva:** dado que AUTH_SECRET falta o mide menos de 32 bytes, cuando el servidor firma o verifica una sesión, entonces `obtenerSecretoAuth()` lanza un error en cualquier entorno, el login responde 503 y no existe ningún secreto por defecto en el código; `npm run build` y la CI siguen sin necesitar el secreto; los tokens firmados con el valor que estuvo en el repositorio dejan de ser válidos.
> 2. **Límite de intentos:** dado N intentos fallidos consecutivos del mismo correo desde el mismo origen dentro de una ventana T (propuesta N = 5, T = 15 min, decisión D5), cuando llega otro, entonces responde 429 con Retry-After y el mismo mensaje genérico de «Credenciales inválidas», sin revelar si la cuenta existe; durante el bloqueo ni una contraseña correcta inicia sesión; un acceso correcto antes del umbral reinicia el contador y pasada la ventana se permite de nuevo.
> 3. **Sin bloqueo cruzado:** dado el bloqueo de un correo desde un origen, entonces el mismo correo desde otro origen no queda bloqueado, para que un tercero no deje fuera al administrador (la política exacta la decide D5).
> 4. **Cabeceras:** dado cualquier respuesta de páginas y API, entonces incluye X-Content-Type-Options: nosniff, Referrer-Policy, protección contra incrustación (frame-ancestors 'none'), Permissions-Policy y Content-Security-Policy, y HSTS cuando APP_URL es https; el login, el panel de administración y el visor siguen funcionando sin violaciones de CSP en la consola.
> 5. **CI bloqueante:** dado un PR que introduce una vulnerabilidad alta o crítica en las dependencias de producción, cuando corre el job «Seguridad», entonces falla y bloquea la fusión (se quita el `|| echo` y el comentario obsoleto sobre next y zod); hoy hay 0 altas o críticas y 1 moderada (semver, dependencia de sharp), que no bloquea.
>
> ## Requisitos no funcionales aplicables
>
> RNF-005 (acceso interno), RNF-006 (credenciales), RNF-003 (la configuración de cabeceras y secretos es parte de la entrega). (propuesta; se confirma al refinar, como la matriz de docs/REQUISITOS_APLICADOS.md).
>
> ## Dependencias y riesgo
>
> * se relaciona con HU-020
> * Riesgo: R06, R08; proponer R19 «Abuso de credenciales por fuerza bruta» en la matriz del informe.
> * Decisión del PO pendiente: D5 (umbral, ventana y política de bloqueo).
>
> ## Prioridad
>
> **Highest** (MoSCoW: Must). Propuesta; confirmar con el Product Owner durante el refinamiento.
>
> ## Nota técnica
>
> No modifica la historia HU-001: la cookie ya es HttpOnly, SameSite=Lax y Secure bajo HTTPS, y el login ya compara contra un hash falso para no revelar si la cuenta existe. El PR #6 (`auth-secret-fix`, cerrado sin fusionar el 07/10) ya propuso exigir el secreto: revisar por qué se cerró y reutilizarlo. Contador de intentos: no depender de la memoria del proceso (se pierde al reiniciar); definir el almacenamiento en el diseño. Detrás del proxy de Dokploy el origen sale de una cabecera reenviada: usar solo la del proxy de confianza. Introducir CSP primero en modo Report-Only si rompe el visor.
>
> ## Tareas técnicas
>
> * **T1: RED - Pruebas automáticas de aceptación BDD (HU-025):** pruebas por criterio, casos límite, errores, permisos y aislamiento entre cuentas.
> * **T2: GREEN - Implementación funcional y persistencia (HU-025):** servicio, repositorio, endpoint y modelo de datos mínimos para pasar T1.
> * **T3: REFACTOR - Optimización, modularización y calidad (HU-025):** capas n→n-1, controlador delgado, sin HTTP en el modelo, interfaz accesible y responsive.
> * **T4: VALIDACIÓN E INTEGRACIÓN - Verificación de criterios y PR (HU-025):** evidencia por criterio, npm test/lint/tsc/build, PR hacia main, revisión por otra persona.
>
> ## DoD
>
> Verificar cada criterio con evidencia; ejecutar `npm test`, `npm run lint` y `tsc` (y `npm run build` si toca rutas, configuración o dependencias); comprobar los RNF declarados; obtener aprobación de una persona distinta del autor; integrar en `main` con Squash and merge; enlazar Jira, PR y commit (docs/definition-of-done.md).
>
> **Estado: propuesta del equipo, no aprobada por el Product Owner.** El sprint y el responsable asignados en Jira son una propuesta, sin fechas; los confirma el PO. Los puntos son una estimación inicial que se confirma con Planning Poker.

## 4. Plan de sprints

Estado real en Jira (21/12/2026): el Sprint 1 (01/10 a 15/10) y el Sprint 2 (09/11 a 23/11) siguen **activos** aunque sus fechas vencieron; el Sprint 3 era futuro, sin fechas, con el nombre «Sprint 3: Microtests» y solo HU-015 (5 SP); el 21/12/2026 se renombró y se amplió (ver abajo). HU-009 (DESARROLLO), HU-010 y HU-014 (Revisión) siguen en el Sprint 2. HU-011 figura «Finalizada» con su PR #26 abierto y cambios solicitados.

| Sprint | Historias | SP | Fechas |
|---|---|---|---|
| 3 (existente, futuro; renombrado) | HU-015 (existente, sin cambios, Ronaldo, 5) + HU-016 (Domingo, 5), HU-025 (164563, 5), HU-023 (Héctor, 3) | 18 | Sin fechas en Jira |
| 4 propuesto | HU-017 (Ronaldo, 5), HU-018 (164563, 5), HU-019 (Héctor, 3), HU-024 (Domingo, 8) | 21 | Por definir por el PO |
| Backlog (sin sprint) | HU-020 (Héctor, 8), HU-021 (Domingo, 13), HU-022 (Ronaldo, 5) | 26 | Quedan fuera de los sprints propuestos |

**Criterio de reparto.** Los Sprints 3 y 4 quedan en 18 y 21 SP, una historia por persona y por sprint (Sprint 1: 21 SP; Sprint 2: 32 SP con unos 25 de capacidad), es decir, dentro de lo que el equipo mostró poder entregar. El Sprint 3 reúne lo que no depende de otras historias nuevas: programar sesiones (HU-016, de la que cuelgan las demás), seguridad de acceso (HU-025, prioridad Highest) y aviso de privacidad (HU-023, antes de seguir guardando datos de personas). El Sprint 4 trae inscripción, capacitadores, asistencia y derechos sobre los datos. No se propone un Sprint 5: el certificado (HU-020), los avisos (HU-021) y las estadísticas (HU-022) dependen de todo lo anterior y de decisiones abiertas del PO (D1, D3, D7), así que **quedan en el backlog** y el PO decide cuándo entran en un sprint. Ninguna historia de un sprint depende de otra que esté en un sprint posterior ni en el backlog.

**Responsables (propuesta, 21/12/2026).** Asignados según quién llevó historias afines: Ronaldo (registro de colaboradores y avance: HU-017 y, en el backlog, HU-022); 164563 (acceso y roles: HU-025, HU-018); Domingo (capacitaciones y activación por correo: HU-016, HU-024 y, en el backlog, HU-021); Héctor (avance y microtest: HU-023, HU-019 y, en el backlog, HU-020). Edmil, que es Product Owner y Scrum Master, no tiene historias asignadas por indicación suya. Carga en los sprints: Ronaldo 5 SP (más HU-015, 5 SP), 164563 10, Domingo 13, Héctor 6; en el backlog quedan 26 SP con responsable propuesto. Es una propuesta del asistente, no un acuerdo del equipo: cada persona puede reasignar.

**Calendario.** La exposición es el 23/12/2026; tres sprints de dos semanas no caben antes de esa fecha. El informe los presenta como backlog evolucionado y plan de trabajo, no como sprints ejecutados.

## 5. Decisiones que le tocan al Product Owner

Ninguna está resuelta. D1 a D5 vienen del borrador; D6 a D8 aparecieron en la revisión.

| # | Pregunta | Afecta a | Origen |
|---|---|---|---|
| D1 | ¿Se amplía el alcance a programación, inscripción, capacitadores, asistencia, certificados, notificaciones y estadísticas de sesiones, que el informe original no incluía? Choca con R14 («congelar alcance»). | HU-016 a HU-022 | Del borrador |
| D2 | ¿Se crea el rol Capacitador con cuenta, o el capacitador es un registro sin cuenta y el administrador marca la asistencia (HU-018 baja a 3 SP y no se toca el núcleo de autenticación)? | HU-018, HU-019 | Del borrador |
| D3 | ¿Qué condición da derecho al certificado (asistencia, microtest aprobado u otra) y se acepta que sea interno y no oficial, aunque HU-011 CA-05 lo excluye del MVP? | HU-020 | Del borrador |
| D4 | ¿Quién es el titular del banco de datos y qué contacto se publica? ¿Plazos de atención de solicitudes y de conservación? ¿Se pide revisión legal del texto? | HU-023, HU-024 | Del borrador |
| D5 | ¿Umbral, ventana y política del bloqueo por intentos fallidos (propuesta 5 intentos en 15 minutos por correo y origen)? | HU-025 | Del borrador |
| D6 | ¿Las sesiones son solo de capacitaciones de ámbito INTERNO? Las PUBLICO las consume gente sin cuenta, que no se puede inscribir. | HU-016, HU-017 | Nueva (revisión del 21/12) |
| D7 | ¿Qué proveedor de correo se usa y cuántas horas antes se envía el recordatorio (propuesta 24)? | HU-021 | Nueva (revisión del 21/12) |
| D8 | ¿La anonimización la ejecuta el administrador (propuesta) o una tarea automática al vencer el plazo? | HU-024 | Nueva (revisión del 21/12) |

## 6. Carga en Jira (hecha el 21/12/2026) y verificación

Con el OK del equipo («dale sube», 21/12/2026) se crearon en el proyecto CGB, en «Tareas por hacer», y se asignaron a sprints:

| Qué | Resultado |
|---|---|
| Historias | 10 Tarea, CGB-81, 86, 91, 96, 101, 106, 111, 116, 121 y 126 (HU-016 a HU-025), con prioridad, SP provisionales (suman 60, de 3 a 13), etiquetas y descripción de la sección 3 |
| Subtareas | 40, T1 a T4 de cada historia, en las claves siguientes a cada historia |
| Vínculos | 19: 16 *Blocks* y 3 *Relates*, según la tabla de vínculos de cada historia (también visibles en CGB-41, CGB-46, CGB-66 y CGB-71; su contenido no cambió) |
| Sprints | «Sprint 3: Supervisión, sesiones y privacidad» (id 3, existente y renombrado; HU-015, 016, 025 y 023; 18 SP), «Sprint 4: Inscripción, asistencia y derechos de datos» (id 34, nuevo; HU-017, 018, 019 y 024; 21 SP). El «Sprint 5: Certificados, avisos y estadísticas» (id 35) se creó y se vació: HU-020, 021 y 022 (26 SP) pasaron al backlog; el sprint vacío puede borrarse desde Jira. Los sprints 3 y 4 son futuros y sin fechas (el PO las define). Las subtareas heredan el sprint de su historia |
| Responsables | Asignados en las 10 historias y sus 40 subtareas, según el reparto de la sección 4 |
| No tocado | HU-001 a HU-015, estados, Sprints 1 a 3; no se iniciaron los Sprints 3 a 5; HU-015 no se modificó ni cambió de responsable; nada aprobado ni movido |

Verificado en Jira tras la carga: tipo, prioridad, SP, etiquetas, vínculos y sprint de las 10 historias, y el sprint heredado en las subtareas de HU-016; las 40 subtareas se comprobaron al crearse. Las historias siguen siendo **propuesta**: faltan las decisiones D1 a D8 del PO, las fechas de los sprints, los responsables y la revisión legal de HU-023 y HU-024.

[`jira-importacion-hu-016-025.csv`](jira-importacion-hu-016-025.csv) queda solo como respaldo del contenido (no se usó para cargar y no crea vínculos).
