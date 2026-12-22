# HU-025 — Proteger el acceso contra abuso de credenciales (CGB-126)

- **Rama:** `feature/CGB-126-proteger-acceso-credenciales` (basada en `origin/main` sobre `3c6200c`)
- **Issue en Jira:** [CGB-126](https://cgb-academy.atlassian.net/browse/CGB-126)
- **Subtareas TDD:** [CGB-127](https://cgb-academy.atlassian.net/browse/CGB-127) (`T1 RED`), [CGB-128](https://cgb-academy.atlassian.net/browse/CGB-128) (`T2 GREEN`), [CGB-129](https://cgb-academy.atlassian.net/browse/CGB-129) (`T3 REFACTOR`), [CGB-130](https://cgb-academy.atlassian.net/browse/CGB-130) (`T4 VALIDACIÓN`)
- **Responsable:** Alex Carpio (`164563`)
- **Estado de decisión del PO:** la política `D5` (`N = 5`, `T = 15 min`) es una **propuesta pendiente de confirmación del Product Owner**.

---

## 1. Matriz de Criterios de Aceptación (CA-01 a CA-05)

| Criterio | Escenario BDD verificado | Prueba automatizada | Estado |
|---|---|---|---|
| **CA-01: Sin secreto de reserva** | `obtenerSecretoAuth()` exige `AUTH_SECRET >= 32` bytes y falla con `ErrorConfiguracionAuth` si falta o es corto; `POST /api/auth/login` responde `503` con `Cache-Control: no-store`; `npm run build` compila sin `AUTH_SECRET`. | `tests/proteccion-acceso.test.mjs` (`CA-01`, límites `31/32/33`) | ✅ PASS |
| **CA-02: Límite de intentos** | Tras `N = 5` fallos en `T = 15 min`, el 6.º intento responde `429` con `Retry-After` y mensaje genérico; durante el bloqueo ni la contraseña correcta inicia sesión; un éxito antes de `N` reinicia el contador; pasada `T` se permite de nuevo. | `tests/proteccion-acceso.test.mjs` (`CA-02`, límites `4/5/6` y `T-1 ms / T`) | ✅ PASS |
| **CA-03: Sin bloqueo cruzado** | Bloquear un correo desde una IP no bloquea al mismo correo desde otro origen; con `TRUST_PROXY=true` toma el último salto de `X-Forwarded-For`; con `TRUST_PROXY=false` ignora cabeceras reenviadas falsas. | `tests/proteccion-acceso.test.mjs` (`CA-03`, tabla de decisión) | ✅ PASS |
| **CA-04: Cabeceras de seguridad** | `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Content-Security-Policy` (`frame-ancestors 'none'`) en páginas y APIs, y `Strict-Transport-Security` solo cuando `APP_URL` es `https://`. | `tests/proteccion-acceso.test.mjs` (`CA-04`) y verificación HTTP sobre `next start` | ✅ PASS |
| **CA-05: CI bloqueante** | `.github/workflows/ci.yml` ejecuta `npm audit --omit=dev --audit-level=high` sin `|| echo`. | `tests/proteccion-acceso.test.mjs` (`CA-05`) y ejecución local de `npm audit` | ✅ PASS |

---

## 2. Comprobación de Requisitos No Funcionales (RNF)

| ID RNF | Requisito No Funcional | Cómo se comprobó |
|---|---|---|
| **RNF-002** | Idioma español | Mensajes uniformes en español (`Credenciales inválidas`, `No pudimos iniciar sesión. Inténtalo más tarde.`). |
| **RNF-003** | Configuración y entrega | `npm run build` exitoso sin `AUTH_SECRET`; variables `TRUST_PROXY`, `AUTH_MAX_INTENTOS` y `AUTH_VENTANA_MIN` documentadas en `.env.example` sin secretos. |
| **RNF-005** | Seguridad de acceso interno | Verificación de sesión y `Same-Origin` intactas (`tests/autenticacion.test.mjs` en verde); cabeceras de seguridad en todas las rutas. |
| **RNF-006** | Credenciales y secretos | Eliminado el secreto de reserva en `src/lib/autenticacion.ts`; `git grep` confirma `0` ocurrencias. |
| **RNF-007** | Minimización de datos | `IntentoAcceso.clave` persiste únicamente el hash `SHA-256` de `correo | origen` (64 hex chars, sin correo ni IP en claro). |

---

## 3. Verificación Técnica Real (21/12/2026)

1. **Cliente Prisma y Tipado:** `npx prisma generate` y `npx tsc --noEmit` → `0` errores.
2. **Linter:** `npm run lint` → `0` errores.
3. **Suite completa de pruebas:** `npm test` → **145/145 pruebas pasando** (134 previas + 11 de `HU-025`, `0` fallos).
4. **Compilación de producción sin `AUTH_SECRET`:** `$env:AUTH_SECRET=""; npm run build` → compilación exitosa (`EXIT 0`).
5. **Auditoría de dependencias:** `npm audit --omit=dev --audit-level=high` → `0` vulnerabilidades altas o críticas (`EXIT 0`; 1 moderada en `semver` dentro de `sharp`).
6. **Cabeceras HTTP reales sobre `next start` (`/login`, `/capacitaciones`, `/api/auth/sesion`):** presencia confirmada de `Content-Security-Policy` (`frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` y `Permissions-Policy`.
7. **Estado de `prisma db push` (`GC-10`):** **no ejecutado** sobre la base compartida de MongoDB Atlas; requiere autorización expresa del administrador antes de aplicar `IntentoAcceso` en Atlas.
8. **Declaración de uso de IA (`GC-17`):** Se empleó Antigravity bajo guía del responsable (Alex Carpio) para estructurar las 4 capas, redactar las pruebas BDD/valores límite/tablas de decisión y ejecutar las verificaciones locales.
