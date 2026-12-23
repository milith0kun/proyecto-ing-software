# HU-024 — Historia, diseño y trazabilidad (`CGB-121`)

Complementa `docs/HU024-VALIDACION.md` según `docs/ARQUITECTURA.md` y `docs/GUIA_DE_REVISION.md`.

## 1. Arquitectura en 4 capas (`n -> n - 1`, DIP + Adapter)

| Capa | Módulo | Responsabilidad |
|---|---|---|
| **1. Presentación (UI)** | `src/app/colaborador/mis-datos/{page,PanelMisDatos}.tsx`, `src/app/admin/derechos-datos/{page,PanelAdminDerechosDatos}.tsx`, `src/app/colaborador/page.tsx`, `src/lib/derechos-datos-cliente.ts` | Vistas protegidas con `usuarioConAviso()`, formularios accesibles ARIA, descarga directa JSON y cliente `fetch` desacoplado. |
| **2. Controlador (API)** | `src/lib/controlador-derechos-datos.ts` y 7 rutas `route.ts` delgadas bajo `/api/colaborador/*` y `/api/admin/*` | Validación de sesión/rol/aviso (`exigirSesionInterna`), rechazo `403` ante `usuarioId` ajeno, cabeceras `Cache-Control: no-store` / `Content-Disposition` y traducción de `ErrorDerechosDatos` o `503`. |
| **3. Dominio / Negocio** | `src/lib/derechos-datos.ts` | Reglas puras sin imports de Next.js ni Prisma: saneamiento de expediente, validación de solicitudes ARCO, baja diferenciada de `PENDIENTE_ACTIVACION`, verificación al milisegundo del plazo de conservación (`PLAZO_CONSERVACION_DIAS`) y generación irreversible del identificador anónimo. |
| **4. Acceso a datos (Adapter)** | `src/lib/repositorio-derechos-datos.ts`, `prisma/schema.prisma` | Único módulo acoplado a `@/lib/prisma`. Transacciones atómicas (`prisma.$transaction`) para baja (desactiva `User` + borra `Sesion`) y anonimización (reemplaza PII en `Colaborador` y `User` conservando `ProgresoCapacitacion`, `IntentoEvaluacion` y `AceptacionAviso`). |

## 2. Principios SOLID y decisiones arquitectónicas

- **SRP y cohesión:** las reglas de derechos ARCO y ciclo de vida viven en `derechos-datos.ts`, la traducción HTTP en `controlador-derechos-datos.ts`, la persistencia en `repositorio-derechos-datos.ts` y el acceso cliente en `derechos-datos-cliente.ts`.
- **DIP e ISP:** `crearServicioDerechosDatos(repositorio)` depende exclusivamente de la interfaz `RepositorioDerechosDatos`, y el controlador acepta `GuardiasDerechosDatos` inyectables para probar aislamiento, permisos y límites en milisegundos sin tocar MongoDB.
- **Monolito modular frente a microservicios (ARQ-13):** la baja y la anonimización requieren atomicidad en MongoDB Atlas entre `colaboradores`, `users` y `sesiones` mediante `prisma.$transaction`, además de consultar el expediente consolidado (`progresos`, `intentosEvaluacion`, `aceptacionesAviso`). Mantenerlo como módulo dentro del monolito evita transacciones distribuidas y respeta `RNF-003`.
- **Dependencias externas y fallo único (ARQ-10, ARQ-11):** la única dependencia externa es MongoDB Atlas vía Prisma. Si falla la base de datos, las transacciones evitan estados parciales y el controlador devuelve `503` genérico sin filtrar trazas internas.
