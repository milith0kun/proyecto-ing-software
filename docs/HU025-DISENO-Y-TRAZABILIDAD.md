# HU-025 — Diseño, arquitectura, pruebas, CI, riesgos y trazabilidad (CGB-126)

Complementa `HU025-VALIDACION.md` integrando los cuatro documentos de Unidad II (diapositivas 3 a 6) y los tres documentos de Unidad III (diapositivas 7 y 8: Pruebas de Software, Integración Continua y Gestión de Riesgos).

## 1. Requisitos e impacto AG-C01 (diapositiva 4)

Como Administrador, quiero que el sistema resista el abuso de credenciales y no dependa de secretos escritos en el código, para proteger las cuentas internas.

- **3 C (Tarjeta + Conversación + Confirmación):**
  - **Tarjeta:** `CGB-126` en Jira (`Sprint 3: Supervisión, sesiones y privacidad`, propuesta pendiente de aprobación del PO).
  - **Conversación:** propuesta de decisión **D5** (*N = 5 intentos fallidos, T = 15 minutos, bloqueo por correo + origen sin bloqueo cruzado*). Se mantiene rotulada como **propuesta pendiente de confirmación del PO** (`REQ-02`, `REQ-12`). No modifica `HU-001` (`PROCESO_HU_ETICAS_LEGALES.md`).
  - **Confirmación:** criterios `CA-01` a `CA-05` verificados con pruebas automatizadas en `tests/proteccion-acceso.test.mjs`.
- **Criterios de aceptación ≠ DoD:** `CA-01` a `CA-05` son propios de `HU-025`. La `Definition of Done` común incorpora `RNF-002` (español), `RNF-003` (configuración de entrega), `RNF-005` (acceso interno) y `RNF-006` (credenciales y secretos fuera del código).
- **Impacto AG-C01.02:** reduce el riesgo de compromiso de cuentas por fuerza bruta, elimina secretos estáticos en el código fuente y refuerza la defensa en profundidad HTTP sin almacenar correos ni IPs en claro (`RNF-007`).

## 2. Arquitectura en capas y decisiones técnicas (diapositiva 6)

El flujo de acceso interno migra de acceso directo a Prisma en `route.ts` hacia las **4 capas estrictas ($n \to n-1$)** de `docs/ARQUITECTURA.md` (reduciendo la deuda conocida de `src/app` de 12 a 10 archivos):

| Capa | Módulo | Responsabilidad |
|---|---|---|
| Controlador (API) | `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/lib/acceso-http.ts` | `route.ts` delega sin importar Prisma; `acceso-http.ts` valida mismo origen (`403`), lee JSON (`400`), extrae origen del cliente y traduce `ErrorDemasiadosIntentos` (`429` + `Retry-After`), `ErrorCredencialesInvalidas` (`401`) y `ErrorConfiguracionAuth` (`503`) |
| Lógica de negocio | `src/lib/servicio-acceso.ts`, `src/lib/proteccion-acceso.ts`, `src/lib/cabeceras-seguridad.ts`, `src/lib/autenticacion.ts` | `servicio-acceso.ts` orquesta `iniciarSesionInterna` y `cerrarSesionInterna` **sin HTTP ni Prisma**, verificando bloqueo activo **antes** de `bcrypt`; `proteccion-acceso.ts` y `cabeceras-seguridad.ts` son dominio puro sin imports externos |
| Acceso a datos | `src/lib/repositorio-acceso.ts`, `prisma/schema.prisma` (`IntentoAcceso`) | Único módulo del flujo que importa `@/lib/prisma`; implementa `RepositorioAcceso` con control optimista (`P2002` + `updatedAt`) |

### Decisiones justificadas
- **Persistencia en MongoDB (`IntentoAcceso`) frente a memoria de proceso:** el estado en memoria se pierde al reiniciar el contenedor en Dokploy; persistir `clave = SHA-256(correo | origen)` resiste reinicios sin guardar correos ni IPs en claro (`RNF-007`).
- **Proxy de confianza Dokploy (`TRUST_PROXY`):** cuando `TRUST_PROXY="true"`, `extraerOrigenCliente` toma el último salto de `X-Forwarded-For` (el que añade el proxy inverso), impidiendo evadir el límite falsificando prefijos; cuando es `"false"`, ignora cabeceras reenviadas.
- **Reutilización del PR #6 (`auth-secret-fix`):** se retomó su propuesta de eliminar el secreto fijo en `obtenerSecretoAuth()`, blindando además `src/proxy.ts`, `permisos.ts`, `admin/layout.tsx` y `colaborador/page.tsx` para que `npm run build` y la CI sigan pasando sin `AUTH_SECRET`.

## 3. Principios de diseño (diapositiva 5)

- **SRP y alta cohesión:** `proteccion-acceso.ts` (reglas de ventana y origen), `cabeceras-seguridad.ts` (política HTTP/CSP) y `servicio-acceso.ts` (casos de uso) tienen una única razón de cambio.
- **DIP y testabilidad (`DIS-01`, `DIS-10`, `DIS-13`):** `iniciarSesionInterna` recibe `RepositorioAcceso`, reloj (`ahora`) y entorno por parámetro opcional, permitiendo probar ventanas temporales y concurrencia sin BD ni `sleep`.
- **Sin sobreingeniería (`DIS-12`):** funciones puras directas en lugar de jerarquías Strategy/Factory innecesarias.

## 4. Pruebas de software (diapositiva 7 — `7_Pruebas_de_Software.pdf`)

- **Niveles aplicados:**
  - *Unitarias (láms. 17, 56):* `obtenerSecretoAuth`, `calcularSiguienteFallo`, `verificarBloqueoActivo`, `extraerOrigenCliente` y `construirCabecerasSeguridad` sin red ni BD.
  - *Integración (láms. 19–20):* `manejarLoginHttp` + `iniciarSesionInterna` + `RepositorioEnMemoria` real (sin mocks de comportamiento).
  - *Sistema HTTP (lám. 21):* verificación de cabeceras reales sobre `next build` + `next start`.
- **Técnicas de caja negra (láms. 27–32):**
  - *Valores límite:* `AUTH_SECRET` de `31`, `32` y `33` bytes; fallos `4`, `5` y `6`; tiempo de bloqueo en `T - 1 ms` y `T` exacto.
  - *Tablas de decisión:* matriz `(TRUST_PROXY: true/false) × (X-Forwarded-For presente/ausente)` y `(APP_URL https/http) × (NODE_ENV production/development)`.
- **FIRST y cero pruebas *flaky* (láms. 50–55):** reloj inyectado (`ahora`) en lugar de `setTimeout`; cada test crea su propio repositorio en memoria.
- **Alcance real (Dijkstra, láms. 7, 11, 33):** las 145 pruebas demuestran que los escenarios especificados de `CA-01` a `CA-05` y regresión pasan; no sustituyen un escaneo dinámico completo (OWASP ZAP) sobre el entorno desplegado ni confirman la decisión `D5` del PO.

## 5. Integración Continua (diapositiva 8 — `8_Integracion_Continua.pdf`)

- En `.github/workflows/ci.yml`, los triggers `push` y `pull_request` sobre `main` (lám. 18) ejecutan en runners `ubuntu-latest` (lám. 14) los jobs `verificar` (`npm ci`, `npm run lint`, `npm test`), `compilar` (`npm run build`) y `seguridad` (`npm audit --omit=dev --audit-level=high`).
- Se eliminó `|| echo ...` del job `seguridad` para que el pipeline falle de forma confiable ante vulnerabilidades altas o críticas (lám. 37).

## 6. Gestión de Riesgos (diapositiva 8 — `8. Gestión de riesgos.pdf`)

| ID | Categoría / Charette | Riesgo | Prob. × Efecto | Estrategia (Prevención / Minimización / Contingencia) |
|---|---|---|---|---|
| **R06** | Producto (Técnico) · Conocido | Secreto JWT fijo en el código (`obtenerSecretoAuth`) | Alto (50–75 %) × Catastrófico | **Prevención:** exigir `AUTH_SECRET >= 32` bytes sin fallback. **Minimización:** `503` seguro sin emitir tokens. **Contingencia:** rotar `AUTH_SECRET` en Dokploy invalidando sesiones previas. |
| **R08** | Producto (Técnico) · Predecible | Ausencia de cabeceras HTTP/CSP o dependencias vulnerables sin bloqueo en CI | Moderado (25–50 %) × Serio | **Prevención:** cabeceras globales en `next.config.ts` y `npm audit` bloqueante en CI. **Minimización:** `frame-ancestors 'none'` y `nosniff`. **Contingencia:** ajustar directiva CSP en `cabeceras-seguridad.ts`. |
| **R19** *(propuesta)* | Producto / Negocio · Predecible | Abuso de credenciales por fuerza bruta / agotamiento de CPU (`bcryptjs`) en login | Moderado (25–50 %) × Serio | **Prevención:** bloqueo persistido (`N = 5`, `T = 15 min`) por hash `SHA-256(correo \| origen)` antes de `bcrypt`. **Minimización:** sin bloqueo cruzado entre orígenes. **Contingencia:** ajustar `AUTH_MAX_INTENTOS` / `AUTH_VENTANA_MIN` por entorno sin redesplegar código. |

*(Priorización Pareto 80/20: estos 3 riesgos concentran el mayor impacto de ciberseguridad en el acceso interno; supervisión continua mediante el job `seguridad` en CI).*

## 7. Trazabilidad y configuración (diapositiva 3)

| Tarea Jira | Commit | Ítem de configuración |
|---|---|---|
| `CGB-127` (`T1 RED`) | `24f5aaa` | `tests/proteccion-acceso.test.mjs` |
| `CGB-128` (`T2 GREEN`) | `79f0195` | `prisma/schema.prisma`, `.env.example`, `next.config.ts`, `.github/workflows/ci.yml`, `src/lib/autenticacion.ts`, `src/lib/proteccion-acceso.ts`, `src/lib/cabeceras-seguridad.ts`, `src/lib/repositorio-acceso.ts`, `src/lib/servicio-acceso.ts`, `src/lib/acceso-http.ts`, `src/lib/permisos.ts`, `src/proxy.ts`, `src/app/admin/layout.tsx`, `src/app/colaborador/page.tsx`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts` |
| `CGB-129` (`T3 REFACTOR`) | `6209d4f` | `tests/proteccion-acceso.test.mjs`, `docs/ARQUITECTURA.md` |
| `CGB-130` (`T4 VALIDACIÓN`) | `c713250` y commit actual | `docs/HU025-DISENO-Y-TRAZABILIDAD.md`, `docs/HU025-VALIDACION.md` |
