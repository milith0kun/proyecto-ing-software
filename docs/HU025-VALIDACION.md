# HU-025 — Proteger el acceso contra abuso de credenciales (CGB-126)

- **Rama inicial integrada:** `feature/CGB-126-proteger-acceso-credenciales` → `main` (`27912bb`, `PR #31`)
- **Rama de cierre de concurrencia, origen y riesgos:** `fix/CGB-126-concurrencia-y-origen-acceso` (desde `origin/main` `8408de5`)
- **Issue en Jira:** [CGB-126](https://cgb-academy.atlassian.net/browse/CGB-126)
- **Subtareas TDD:** [CGB-127](https://cgb-academy.atlassian.net/browse/CGB-127) (`T1 RED`), [CGB-128](https://cgb-academy.atlassian.net/browse/CGB-128) (`T2 GREEN`), [CGB-129](https://cgb-academy.atlassian.net/browse/CGB-129) (`T3 REFACTOR`), [CGB-130](https://cgb-academy.atlassian.net/browse/CGB-130) (`T4 VALIDACIÓN`)
- **Responsable:** Alex Carpio (`164563`)
- **Decisión del PO (`D5`):** **confirmada y registrada en Jira `CGB-126` (`comentario 10176`)** — `N = 5` intentos fallidos en ventana `T = 15` minutos por `(correo, origen verificado)` sin bloqueo cruzado.

---

## 1. Matriz de Criterios de Aceptación (CA-01 a CA-05)

| Criterio | Escenario BDD verificado (incluye concurrencia y modo sin proxy) | Prueba automatizada independiente | Estado |
|---|---|---|---|
| **CA-01: Sin secreto de reserva** | `obtenerSecretoAuth()` exige `AUTH_SECRET >= 32` bytes y falla con `ErrorConfiguracionAuth` si falta o es corto; `POST /api/auth/login` responde `503` con `Cache-Control: no-store` y registra evento `error` sin filtrar credenciales; `npm run build` compila sin `AUTH_SECRET`. | `tests/proteccion-acceso.test.mjs` (`CA-01`, límites `31/32/33` y `ARQ-15`) | ✅ PASS |
| **CA-02: Límite de intentos y concurrencia** | Reserva atómica previa a `bcrypt`: tras `N = 5` fallos en `T = 15 min` (secuenciales o en ráfaga simultánea de `40` solicitudes, donde solo `5` ejecutan `bcrypt` y `35` reciben `429`), rechaza con `429` + `Retry-After` + mensaje genérico; un acierto en los intentos `1..5` inicia sesión (`200`) y reinicia el contador; pasada `T` se libera. En `/login` se muestra cuántos minutos esperar según `Retry-After`. | `tests/proteccion-acceso.test.mjs` (`CA-02`, `DIS-14 / ARQ-14` ráfaga de 40, límites `4/5/6` y `T-1 ms / T`) | ✅ PASS |
| **CA-03: Sin bloqueo cruzado y modo sin proxy** | Con `TRUST_PROXY=true` (último salto de `X-Forwarded-For`) o IP de socket directa aísla por `(correo, ip:<IP>)` sin bloqueo cruzado entre equipos. Con `TRUST_PROXY=false` sin IP verificada (`null`), mantiene activo `CA-02` limitando por correo (`429` al 6.º fallo), no bloquea otras cuentas y en `NODE_ENV=production` emite aviso `warn` exigiendo `TRUST_PROXY=true`. | `tests/proteccion-acceso.test.mjs` (`CA-02 sin TRUST_PROXY`, `CA-03` y `PRU-05`) | ✅ PASS |
| **CA-04: Cabeceras de seguridad** | `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Content-Security-Policy` (`frame-ancestors 'none'`) en páginas y APIs, y `Strict-Transport-Security` cuando `APP_URL` es `https://` al compilar (`next build`). | `tests/proteccion-acceso.test.mjs` (`CA-04`) y verificación sobre `next start` | ✅ PASS |
| **CA-05: CI bloqueante** | `.github/workflows/ci.yml` ejecuta `npm audit --omit=dev --audit-level=high` sin `|| echo`. | `tests/proteccion-acceso.test.mjs` (`CA-05`) y job `Seguridad` en GitHub Actions | ✅ PASS |

> **Nota de alcance honesto (`PRU-25`):** Con IP verificada (`TRUST_PROXY="true"` tras el proxy inverso de Dokploy o IP directa de socket) se cumplen simultáneamente `CA-02` y `CA-03` por `(correo, IP)`. Sin IP verificada (`TRUST_PROXY="false"` sin IP de socket), el límite `CA-02` permanece activo por correo (`D5`) y en `NODE_ENV="production"` se registra una advertencia para activar `TRUST_PROXY="true"`. En Dokploy quedan por comprobar visualmente `TRUST_PROXY="true"`, `APP_URL="https://..."` en tiempo de build (`HSTS`) y consola sin alertas CSP (`responsable: Edmil Saire / Alex Carpio, fecha: 23/12/2026`).

---

## 2. Comprobación de Requisitos No Funcionales (RNF)

| ID RNF | Requisito No Funcional | Cómo se comprobó |
|---|---|---|
| **RNF-002** | Idioma español | Mensajes uniformes en español en API y en `/login` (incluyendo indicación de minutos de espera ante `429`). |
| **RNF-003** | Configuración y entrega | `npm run build` exitoso sin `AUTH_SECRET`; comportamiento de `TRUST_PROXY`, `APP_URL` (build-time `HSTS`), `AUTH_MAX_INTENTOS` y `AUTH_VENTANA_MIN` documentado en `.env.example`. |
| **RNF-005** | Seguridad de acceso interno | Verificación de sesión, `Same-Origin` en login/logout (`tests/autenticacion.test.mjs` y `PRU-08` en verde) y cabeceras globales de seguridad. |
| **RNF-006** | Credenciales y secretos | Secreto de reserva eliminado (`0` ocurrencias en el repositorio) y eventos de observabilidad `[auth]` verificados sin filtrar correos ni contraseñas. |
| **RNF-007** | Minimización de datos | `IntentoAcceso.clave` persiste únicamente `HMAC-SHA256(AUTH_SECRET, correo \| origen)` (64 hex chars, sin correo ni IP en claro y resistente a tablas arcoíris sin el secreto). |

---

## 3. Verificación Técnica Real (22/12/2026)

1. **Cliente Prisma y esquema en Atlas (`GC-10`):** `npx prisma generate` y `npx tsc --noEmit` → `0` errores. Colección `intentos_acceso` e índice único `clave` ya aplicados en MongoDB Atlas mediante `npx prisma db push` tras integrar `PR #31`.
2. **Linter:** `npm run lint` → `0` errores.
3. **Suite completa e independencia (`PRU-17`, `PRU-21`):** `npm test` → **270/270 pruebas pasando** sobre `main` (`94a0400`, `0` fallos), con **13/13 casos `test()` independientes** en `tests/proteccion-acceso.test.mjs` (incluyendo filtro por estado previo en `repositorioAccesoPrisma`).
4. **Sondas reproducidas (`DIS-14`, `CA-03`):**
   - Ráfaga de **40 solicitudes simultáneas** contra el mismo `(correo, IP)` → **5 respuestas `401`**, **35 respuestas `429`** y exactamente **5 verificaciones de cuenta/`bcrypt`**.
   - Sonda **sin `TRUST_PROXY` (`TRUST_PROXY=false` sin IP)** → el límite `CA-02` sigue activo por correo (`429` al 6.º intento), no bloquea otros correos y en `NODE_ENV=production` registra aviso `warn` exigiendo `TRUST_PROXY=true`.
5. **Compilación de producción sin `AUTH_SECRET`:** `$env:AUTH_SECRET=""; npm run build` → `EXIT 0`.
6. **Auditoría de dependencias:** `npm audit --omit=dev --audit-level=high` → `0` vulnerabilidades altas o críticas.
7. **Declaración de uso de IA (`GC-17`):** Se empleó Antigravity bajo supervisión del autor (Alex Carpio) para implementar la reserva atómica previa a `bcrypt`, el aislamiento sin comodines en `TRUST_PROXY=false`, la derivación `HMAC-SHA256` y las sondas automatizadas de concurrencia.

---

## 4. Riesgos de esta HU (Anexo A y Diapositiva 8 de Gestión de Riesgos)

| ID | Categoría y Previsibilidad | Riesgo | P | I | Nivel | Estrategias (Prevención / Minimización / Contingencia) | Medida verificable y estado | Responsable y Fecha |
|---|---|---|---|---|---|---|---|---|
| **R06** | Producto (Técnico) · Conocido *(ocurrido y cerrado)* | Secreto JWT fijo en `obtenerSecretoAuth` o vulnerabilidades altas sin bloqueo en CI | 4 | 5 | **Crítico (20)** | **Prevención:** exigir `AUTH_SECRET >= 32` bytes sin fallback y `npm audit --audit-level=high` bloqueante. **Minimización:** `503` sin emitir sesión. **Contingencia:** rotar `AUTH_SECRET` en Dokploy invalidando tokens previos. | `CA-01` (`31/32/33` bytes) y `CA-05` en verde. **Cerrado** (`27912bb`). Residual: bajo (verificar longitud del secreto en Dokploy). | Alex Carpio (`164563`) · `22/12/2026` |
| **R08** | Producto (Técnico) · Predecible | Ausencia de cabeceras HTTP/CSP en `next.config.ts` | 3 | 4 | **Alto (12)** | **Prevención:** `CSP` (`frame-ancestors 'none'`), `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y `HSTS` con `APP_URL` `https://`. **Minimización:** aislamiento de origen. **Contingencia:** ajustar directiva en `cabeceras-seguridad.ts` y recompilar. | `CA-04` en verde. Residual: comprobar consola CSP y `HSTS` en el dominio HTTPS desplegado (`23/12/2026`). | Alex Carpio (`164563`) · `22/12/2026` |
| **R19** | Producto / Negocio · Predecible | Fuerza bruta secuencial o en ráfaga simultánea sobre `POST /api/auth/login` (`bcrypt`) | 3 | 4 | **Alto (12)** | **Prevención:** reserva atómica en `IntentoAcceso` (`N = 5`, `T = 15 min`, **D5 confirmada**) con `HMAC-SHA256(AUTH_SECRET)` antes de `bcrypt`. **Minimización:** `429` inmediato + log `warn` sin PII. **Contingencia:** ajustar `AUTH_MAX_INTENTOS` / `AUTH_VENTANA_MIN` en entorno. | Sonda de `40` intentos simultáneos (`5` verificaciones, `35` bloqueos `429`). Residual: bajo. | Alex Carpio (`164563`) · `22/12/2026` |
| **R20** | Producto / Ético-Disponibilidad · Predecible | Falta de `TRUST_PROXY="true"` en producción impide distinguir equipos por IP (`CA-03`) | 3 | 4 | **Alto (12)** | **Prevención:** `TRUST_PROXY="true"` en Dokploy (`ip:<IP>`); sin IP verificada `extraerOrigenCliente` retorna `null`, mantiene activo `CA-02` por correo (`D5`) y emite `warn` en `NODE_ENV=production`. **Minimización:** mensaje en `/login` con minutos de espera. **Contingencia:** activar `TRUST_PROXY="true"` detrás del proxy inverso de Dokploy. | `CA-02` sin `TRUST_PROXY` responde `429` al 6.º intento y `CA-03` aísla IPs con `TRUST_PROXY=true` o socket. Residual: bajo. | Alex Carpio (`164563`) · `22/12/2026` |

- **Supervisión y lecciones (`RIE-12`, `RIE-15`):** Se incorporaron como mejoras efectivas las tres lecciones de la revisión post-fusión: `HMAC-SHA256` con `AUTH_SECRET`, reserva atómica previa a `bcrypt` y eliminación del comodín de origen compartido. Supervisión en producción mediante alertas `[auth]` en Dokploy (`Edmil Saire / Alex Carpio`, `23/12/2026`).
