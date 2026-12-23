# HU-025 — Diseño, arquitectura, pruebas, CI, riesgos y trazabilidad (CGB-126)

Complementa `HU025-VALIDACION.md` integrando los cuatro documentos de Unidad II (diapositivas 3 a 6) y los tres documentos de Unidad III (diapositivas 7 y 8: Pruebas de Software, Integración Continua y Gestión de Riesgos).

## 1. Requisitos, caso de uso e impacto AG-C01 (diapositiva 4)

Como Administrador, quiero que el sistema resista el abuso de credenciales y no dependa de secretos escritos en el código, para proteger las cuentas internas.

- **3 C (Tarjeta + Conversación + Confirmación):**
  - **Tarjeta:** `CGB-126` en Jira (`Sprint 3: Supervisión, sesiones y privacidad`).
  - **Conversación:** decisión **D5 confirmada y registrada en Jira `CGB-126` (`comentario 10176`)**: *`N = 5` intentos fallidos dentro de `T = 15` minutos, bloqueo por `(correo, origen verificado)` sin bloqueo cruzado entre orígenes*. No altera el flujo funcional de `HU-001` (`PROCESO_HU_ETICAS_LEGALES.md`).
  - **Confirmación:** criterios `CA-01` a `CA-05` verificados con pruebas automatizadas independientes en `tests/proteccion-acceso.test.mjs`, incluyendo ráfagas concurrentes (`40` peticiones simultáneas) y comportamiento sin proxy (`TRUST_PROXY=false`).
- **Criterios de aceptación ≠ DoD (`REQ-06`):** `CA-01` a `CA-05` son específicos de `HU-025`; la `Definition of Done` común (`docs/definition-of-done.md`) exige además verificación de `RNF-002`, `RNF-003`, `RNF-005`, `RNF-006`, `RNF-007`, CI en verde y comprobación en despliegue.
- **Épica y medida de éxito (`REQ-16`):** perteneciente a la iniciativa de seguridad ética y técnica (`AG-C01.02`). **Medidas verificables de éxito:** (1) `0` secretos estáticos en el repositorio; (2) máximo `5` verificaciones `bcrypt` ejecutadas ante una ráfaga concurrente de `40` intentos sobre el mismo `(correo, IP)`; (3) `0` bloqueos cruzados (`429`) contra otros clientes cuando `TRUST_PROXY=false` o la IP no está verificada; (4) `0` vulnerabilidades altas/críticas permitidas en `npm audit` de CI.
- **Impacto AG-C01.02 (`REQ-08`):** mitiga fuerza bruta y denegación de servicio por agotamiento de CPU en `bcrypt`, deriva la clave persistida con **`HMAC-SHA256(AUTH_SECRET, correo | origen)`** (impidiendo comprobar correos conocidos mediante tablas arcoíris sin poseer `AUTH_SECRET`, `RNF-007`) y evita que un tercero provoque el bloqueo malintencionado de la cuenta administradora desde otro origen.

### Caso de uso con flujos alternativos (`REQ-09`: `CU-025 Iniciar sesión interna protegida`)
- **Actor:** Usuario interno (`ADMINISTRADOR`, `CAPACITADOR` o `COLABORADOR`).
- **Flujo principal:** (1) El usuario envía correo y contraseña desde el mismo origen; (2) el sistema valida `AUTH_SECRET >= 32` bytes; (3) si existe IP verificada (`TRUST_PROXY=true` con cabecera de proxy o IP directa de socket), reserva atómicamente una ranura `<= 5` en `IntentoAcceso` antes de verificar la clave; (4) verifica credenciales con `bcrypt`; (5) reinicia el contador `IntentoAcceso`, crea la sesión persistida y redirige según rol (`200`).
- **Flujos alternativos:**
  - *A1 — Credenciales inválidas antes del umbral (`1..5` fallos):* la ranura ya quedó contabilizada (en el 5.º fallo fija `bloqueadoHasta = ahora + 15 min`); responde `401` con mensaje genérico `Credenciales inválidas`.
  - *A2 — Umbral superado o ráfaga simultánea (`>= 6.º` intento en ventana de `15 min`):* `reservarIntentoAcceso` detecta `bloqueadoHasta > ahora` **antes** de consultar `users` o ejecutar `bcrypt`, registra advertencia de observabilidad sin PII y responde `429` con cabecera `Retry-After`; la vista `/login` informa cuántos minutos esperar (`ARQ-12`).
  - *A3 — Origen sin IP verificada (`TRUST_PROXY=false` sin IP de socket o proxy sin cabeceras):* `extraerOrigenCliente` devuelve `null`; siguiendo `D5`, el límite `CA-02` permanece activo agrupando por correo (`${correo}|correo`) sin compartir con cubetas de IP verificada (`${correo}|ip:${ip}`), y en `NODE_ENV=production` registra advertencia `warn` exigiendo `TRUST_PROXY=true` tras el proxy inverso para garantizar `CA-03`.
  - *A4 — `AUTH_SECRET` ausente/corto o fallo de infraestructura:* registra evento de error (`ARQ-15`) sin exponer secretos y responde `503` con `Cache-Control: no-store`.

## 2. Arquitectura en capas, impacto y decisiones técnicas (diapositivas 3 y 6)

El flujo de acceso interno respeta las **4 capas estrictas ($n \to n-1$)** de `docs/ARQUITECTURA.md`:

| Capa | Módulo | Responsabilidad |
|---|---|---|
| Vista | `src/app/login/page.tsx` | Envía credenciales a `/api/auth/login` y, ante `429`, lee `Retry-After` para indicar al usuario cuántos minutos esperar (`ARQ-12`) |
| Controlador (API) | `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/lib/acceso-http.ts` | Valida `Same-Origin` (`403`), extrae IP verificada (`string \| null`), registra eventos `warn`/`error` sin PII (`ARQ-15`) y traduce errores a `400`, `401`, `429` (`Retry-After`) y `503` |
| Lógica de negocio y dominio | `src/lib/servicio-acceso.ts`, `src/lib/proteccion-acceso.ts`, `src/lib/cabeceras-seguridad.ts`, `src/lib/autenticacion.ts` | Reserva atómicamente el intento **antes** de `bcrypt` con clave `HMAC-SHA256(AUTH_SECRET)`, sin dependencias HTTP ni Prisma (`ARQ-04`, `ARQ-05`) |
| Acceso a datos | `src/lib/repositorio-acceso.ts`, `prisma/schema.prisma` (`IntentoAcceso`) | Único módulo que importa `@/lib/prisma`; garantiza atomicidad mediante índice único `clave` (`P2002`) y actualización condicional (`CAS` sobre `fallos`, `ventanaDesde` y `bloqueadoHasta`) |

### Decisiones técnicas y costo futuro (`GC-22`, `ARQ-10`, `ARQ-11`, `ARQ-14`)
- **Reserva atómica previa a `bcrypt` (`DIS-14`, `ARQ-14`):** contar después de `bcrypt` permitía que 40 solicitudes concurrentes verificaran 40 contraseñas en paralelo. Reservar la ranura antes de `autenticar()` mediante `create` (`P2002`) + `updateMany` condicionado al estado previo garantiza que en una ráfaga de 40 peticiones simultáneas solo 5 ejecuten `bcrypt` (`401`) y las 35 restantes reciban `429` inmediato; si el 5.º intento acierta la contraseña, `reiniciarIntentoAcceso` limpia el registro.
- **Comportamiento seguro con y sin proxy de confianza (`GC-22`, `DIS-11`, `ARQ-11`):** en Dokploy (detrás de Traefik) debe declararse `TRUST_PROXY="true"` para aislar por el último salto de `X-Forwarded-For` (`CA-03`). Si `TRUST_PROXY="false"` y el runtime no entrega IP de socket, `extraerOrigenCliente` devuelve `null`: el límite `CA-02` sigue activo por correo (`5` intentos en `15 min`) y en `NODE_ENV="production"` emite advertencia explícita (`warn`) para configurar `TRUST_PROXY="true"`.
- **Cabeceras fijadas en tiempo de compilación (`ARQ-10`):** Next.js evalúa `next.config.ts -> headers()` al ejecutar `next build` (quedando plasmadas en `.next/routes-manifest.json`). Por ello, en el contenedor de Dokploy `APP_URL="https://..."` debe estar presente en tiempo de build para incluir `Strict-Transport-Security` (`HSTS`).

## 3. Principios de diseño (diapositiva 5)

- **SRP, alta cohesión y ausencia de comodines compartidos (`DIS-05`, `DIS-07`, `DIS-11`):** `extraerOrigenCliente` modela explícitamente la ausencia de IP verificada con `null` en vez de cadenas mágicas (`'directo'`).
- **DIP y testabilidad (`DIS-01`, `DIS-10`, `DIS-13`):** `iniciarSesionInterna` y `manejarLoginHttp` reciben repositorio, reloj (`ahora`), entorno, `ipDirecta` y `registrarEvento` por parámetro opcional.

## 4. Pruebas de software (diapositiva 7 — `7_Pruebas_de_Software.pdf`)

- **Independencia total (`PRU-17`):** 13 casos `test()` independientes de nivel superior en `tests/proteccion-acceso.test.mjs`, ejecutables de forma aislada y con cobertura directa sobre `repositorioAccesoPrisma.actualizarIntentoAccesoSiNoCambio`.
- **Sondas de concurrencia y aislamiento (`PRU-08`, `PRU-11`, `DIS-14`):** prueba concurrente determinista con `40` solicitudes simultáneas (`5` respuestas `401`, `35` respuestas `429` y exactamente `5` consultas de cuenta/`bcrypt`), sonda sin proxy (`TRUST_PROXY=false` sin bloqueo cruzado `429`) y cobertura completa de `manejarLogoutHttp` y observabilidad (`ARQ-15`).
- **Alcance honesto (`PRU-25`):** `CA-02` (bloqueo por origen) opera cuando el servidor dispone de IP verificada (`TRUST_PROXY=true` tras el proxy de Dokploy o IP de socket); sin IP verificada prevalece `CA-03` (no bloquear cruzadamente a terceros). Las pruebas automatizadas no sustituyen la verificación de variables e índices en el entorno desplegado ni un escaneo dinámico externo con OWASP ZAP.

## 5. Integración Continua (diapositiva 8 — `8_Integracion_Continua.pdf`)

- `.github/workflows/ci.yml` ejecuta en paralelo `Lint y pruebas`, `Build` y `Seguridad` (`npm audit --omit=dev --audit-level=high` bloqueante sin `|| echo`, `CI-08`), manteniendo entregas incrementales verificadas en cada `PR` y `push` a `main`.

## 6. Gestión de Riesgos (diapositiva 8 — `8. Gestión de riesgos.pdf`)

| ID | Categoría (4 P) y Previsibilidad | Riesgo (causa → efecto) | Prob. × Efecto (Nivel) | Estrategias (Prevención / Minimización / Contingencia) | Medida verificable | Responsable y Fecha |
|---|---|---|---|---|---|---|
| **R06** *(ocurrido y cerrado)* | Producto (Técnico) · Conocido | Secreto JWT de reserva en código fuente → falsificación de sesiones administrativas | 4 × 5 (**Crítico — 20**) | **Prevención:** exigir `AUTH_SECRET >= 32` bytes sin fallback (`PR #31`). **Minimización:** `503` sin emitir cookies si falta. **Contingencia:** rotar `AUTH_SECRET` en Dokploy invalidando sesiones activas. | `0` ocurrencias del fallback en código y `CA-01` (`31/32/33` bytes) en CI. *Cerrado el 22/12/2026 (`27912bb`).* | Alex Carpio (`164563`) · `22/12/2026` |
| **R08** | Producto (Técnico) · Predecible | Falta de cabeceras HTTP/CSP o dependencias con CVE alto en producción → XSS / clickjacking | 3 × 4 (**Alto — 12**) | **Prevención:** cabeceras globales en `next.config.ts` y `npm audit --audit-level=high` bloqueante en CI. **Minimización:** `frame-ancestors 'none'` y `nosniff`. **Contingencia:** actualizar dependencia o ajustar directiva CSP y redesplegar. | `CA-04` y `CA-05` en verde; `0` vulnerabilidades altas/críticas en CI. | Alex Carpio (`164563`) · `22/12/2026` |
| **R19** | Producto / Negocio · Predecible | Ráfaga concurrente de fuerza bruta en `/api/auth/login` → saturación de CPU (`bcrypt`) o compromiso de cuenta | 3 × 4 (**Alto — 12**) | **Prevención:** reserva atómica en `IntentoAcceso` (`N = 5`, `T = 15 min`) con `HMAC-SHA256(AUTH_SECRET)` **antes** de `bcrypt`. **Minimización:** rechazo inmediato `429` + registro `warn`. **Contingencia:** reducir `AUTH_MAX_INTENTOS` o ampliar `AUTH_VENTANA_MIN` en Dokploy sin tocar código. | En ráfaga de `40` peticiones simultáneas: `<= 5` verificaciones `bcrypt` y `35` respuestas `429`. | Alex Carpio (`164563`) · `22/12/2026` |
| **R20** *(ético / disponibilidad)* | Producto / Proyecto · Predecible | Proxy sin `TRUST_PROXY` en producción o falta de IP verificada → imposibilidad de distinguir equipos distintos (`CA-03`) | 3 × 4 (**Alto — 12**) | **Prevención:** `TRUST_PROXY="true"` en Dokploy (`ip:<IP>`); sin IP verificada `extraerOrigenCliente` devuelve `null`, mantiene `CA-02` activo por correo (`correo`) y emite `warn` en `NODE_ENV=production`. **Minimización:** ventana acotada (`15 min`) e indicación de espera en `/login`. **Contingencia:** activar `TRUST_PROXY="true"` tras Traefik o limpiar `intentos_acceso` en Atlas. | `CA-02` sin `TRUST_PROXY` responde `429` al 6.º fallo y emite `warn` en producción; con `TRUST_PROXY=true` o IP directa aísla orígenes (`CA-03`). | Alex Carpio (`164563`) · `22/12/2026` |

- **Supervisión continua y lecciones aprendidas (`RIE-12`, `RIE-14`, `RIE-15`):**
  1. *Riesgo materializado y cerrado (`RIE-14`):* `R06` existía en la línea base inicial (`autenticacion.ts` tenía un secreto fijo); se erradicó en `27912bb` y queda vigilado por regresión en cada corrida de CI.
  2. *Lecciones aplicadas (`RIE-15`):* (a) reemplazar `SHA-256` sin sal por `HMAC-SHA256` con `AUTH_SECRET` para impedir ataques de diccionario sobre correos conocidos en la colección `intentos_acceso`; (b) reservar el intento atómicamente *antes* del cálculo costoso (`bcrypt`), no después; (c) nunca agrupar orígenes desconocidos bajo una clave constante compartida.
  3. *Supervisión en Sprint 4 y despliegue (`RIE-12`):* revisión de eventos `[auth]` (`429` y `503`) en los logs de Dokploy y validación de `TRUST_PROXY="true"`, `AUTH_SECRET` y `APP_URL="https://..."` en cada despliegue a producción (responsable de verificación en servidor: Edmil Saire / Alex Carpio, `23/12/2026`).

## 7. Trazabilidad y configuración (diapositiva 3)

| Tarea Jira | Fase / Entrega | Ítems de configuración |
|---|---|---|
| `CGB-127` (`T1 RED`) | Pruebas BDD iniciales (`PR #31`) y sondas de concurrencia/origen (`PR` de cierre) | `tests/proteccion-acceso.test.mjs` |
| `CGB-128` (`T2 GREEN`) | Implementación 4 capas, reserva atómica previa a `bcrypt`, `HMAC-SHA256`, aislamiento sin proxy y observabilidad | `prisma/schema.prisma`, `.env.example`, `next.config.ts`, `.github/workflows/ci.yml`, `src/lib/autenticacion.ts`, `src/lib/proteccion-acceso.ts`, `src/lib/cabeceras-seguridad.ts`, `src/lib/repositorio-acceso.ts`, `src/lib/servicio-acceso.ts`, `src/lib/acceso-http.ts`, `src/app/login/page.tsx` |
| `CGB-129` (`T3 REFACTOR`) | Independencia de suites `test()`, indicación de espera `Retry-After` en UI y limpieza de capas | `tests/proteccion-acceso.test.mjs`, `src/app/login/page.tsx`, `docs/ARQUITECTURA.md` |
| `CGB-130` (`T4 VALIDACIÓN`) | Documentación de decisiones `D5`, caso de uso `CU-025`, riesgos con responsable/fecha y lecciones | `docs/HU025-DISENO-Y-TRAZABILIDAD.md`, `docs/HU025-VALIDACION.md` |
