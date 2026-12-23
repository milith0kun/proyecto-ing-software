# HU-019 — Historia, diseño y trazabilidad (`CGB-96`)

Complementa `docs/HU019-VALIDACION.md` según `docs/ARQUITECTURA.md` y `docs/GUIA_DE_REVISION.md`.

## 1. Arquitectura en 4 capas (`n -> n - 1`, DIP + Adapter)

| Capa | Módulo | Responsabilidad |
|---|---|---|
| **1. Presentación (UI)** | `src/app/colaborador/mis-sesiones/[sesionId]/asistencia/{page,PanelAsistenciaCapacitador}.tsx`, `src/app/colaborador/mi-asistencia/{page,PanelMiAsistencia}.tsx`, `src/app/admin/asistencia/{page,PanelResumenAsistenciaAdmin}.tsx`, `src/lib/asistencia-cliente.ts` | Interfaz diferenciada para los 3 actores (Capacitador marca/corrige, Colaborador consulta su asistencia, Administrador consulta resumen con fórmula visible) desacoplada vía cliente `fetch`. |
| **2. Controlador (API)** | `src/lib/controlador-asistencia.ts` y 3 rutas `route.ts` delgadas (`/api/sesiones/[id]/asistencia`, `/api/colaborador/mi-asistencia`, `/api/admin/asistencia`) | Control estricto de roles/alcance (`exigirCapacitador`, `exigirSesionInterna`, guardia admin), rechazo `403` ante `usuarioId` ajeno y traducción de `ErrorAsistencia` o `503`. |
| **3. Dominio / Negocio** | `src/lib/asistencia.ts` | Reglas puras sin Next.js ni Prisma: verificación al milisegundo `ahora >= sesion.inicio`, alcance estricto por `capacitadorId` e `inscripcion.sesionId`, historial inmutable de correcciones (`CambioAsistencia`) y fórmula de resumen `calcularResumenAsistencia`. |
| **4. Acceso a datos (Adapter)** | `src/lib/repositorio-asistencia.ts`, `prisma/schema.prisma` | Único módulo acoplado a `@/lib/prisma`; `upsert` único por `inscripcionId` en `asistencias_sesion` con `onDelete: Restrict`. |

## 2. Principios SOLID y justificación arquitectónica

- **SRP y DIP:** `crearServicioAsistencia(repositorio)` depende únicamente de `RepositorioAsistencia` y el controlador inyecta `GuardiasAsistencia` para pruebas rápidas en memoria sin tocar MongoDB.
- **Monolito modular frente a microservicios (ARQ-13):** la asistencia depende directamente de `SesionCapacitacion` (`HU-016`/`HU-018`) e `InscripcionSesion` (`HU-017`) en la misma base MongoDB Atlas; mantenerlo como módulo cohesivo evita llamadas entre servicios y respeta `RNF-003`.
- **Dependencias externas y fallo único (ARQ-10, ARQ-11):** depende exclusivamente de MongoDB Atlas vía Prisma; fallos de BD devuelven `503` genérico en español sin filtrar trazas.
