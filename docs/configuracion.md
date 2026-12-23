# Gestión de configuración y control de cambios — CGB Academy

**Propósito:** que el equipo pueda identificar qué versión revisó, reconstruirla y explicar quién aprobó cada cambio.
**Estado inicial:** inventario propuesto para el equipo; una etiqueta Git o un merge no constituyen por sí solos una línea base aprobada.

## Inventario de elementos de configuración

| Elemento | Ubicación canónica | Versión / forma de identificarlo | Responsable de actualización |
|---|---|---|---|
| Código y rutas de la aplicación | `src/`, `prisma/` | Commit de Git en `main` | Persona responsable de la historia; revisor técnico valida el diff |
| Dependencias JavaScript | `package.json`, `package-lock.json` | Versión del manifiesto y lockfile; instalación con `npm ci` | Persona responsable de cambios de dependencias; aprobación técnica en PR |
| Variables de entorno | `.env.example`, `.gitignore` y almacén seguro de cada entorno | Nombres/documentación versionados; valores reales fuera de Git | Responsable técnico del entorno |
| Requisitos y alcance | `informe/informe.md`, `docs/REQUISITOS_APLICADOS.md`, `CGB_Academy_Requerimientos_Funcionales_y_No_Funcionales.pdf`, Jira CGB | Revisión del documento, clave de Jira y commit | Product Owner valida alcance; autor mantiene enlaces |
| Pruebas | `tests/`, scripts de `package.json` | Commit; comando y resultado en PR | Autor de la historia y persona revisora |
| Proceso e instrucciones para agentes | `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `skills/`, `docs/` | Commit de Git | Equipo de desarrollo; cambios de política revisados por el equipo |
| Entrega aprobada | Tag/release de GitHub, cuando exista una entrega | Tag ligado a un SHA, notas, checks y aprobación | Responsable de release y Product Owner |
| Integración continua | `.github/workflows/ci.yml` | Commit de Git; resultado del check `CI / Lint y pruebas` en cada PR | Equipo de desarrollo; cambios revisados en PR |

`package-lock.json` es el lockfile versionado y npm es el gestor acordado. No agregar archivos `.env`, tokens, claves ni datos personales reales. `.env.example` debe usar valores ficticios y explicar solo los nombres requeridos.

Desde el 17 de noviembre de 2026 la CI de GitHub Actions ejecuta `npm ci`, `npm run lint`, `npm test` y `npm run build` en cada PR hacia `main`, y un `npm audit` informativo de las dependencias de producción. A esa fecha no existen tags ni releases publicados: no se anuncia una línea base de release inexistente.

## Aprobación de una línea base

Para declarar una demostración o entrega como línea base, registrar:

1. Identificador de versión o tag y SHA completo de `main`.
2. Alcance incluido y exclusiones conocidas.
3. `package.json` y `package-lock.json` de ese commit, más los pasos de instalación y ejecución.
4. Entorno necesario sin copiar secretos; responsable de facilitar cada variable segura.
5. Comandos de prueba/build ejecutados, fecha, resultado y enlaces de evidencia.
6. Aprobación de alcance del Product Owner y conformidad técnica de la persona integradora/revisora, con fecha.

El equipo crea el tag y las notas de release después de aceptar esos datos. No retaggear ni mover un tag de versión publicado; una corrección genera otra versión identificable. Si aún no hay aprobación, se escribe **“pendiente de aprobación como línea base”**.

## Control de cambios

Cada cambio se registra en una historia/tarea de Jira y sigue esta secuencia:

1. **Proponer:** registrar problema o necesidad, evidencia o hipótesis, prioridad y resultado esperado.
2. **Evaluar impacto:** revisar comportamiento, criterios, interfaces/API, datos, pruebas, documentación, privacidad/seguridad, accesibilidad, alcance, coste y fecha.
3. **Decidir:** Product Owner acepta el cambio de producto o lo rechaza/pospone con razón; responsable técnico define la implementación. No se reemplaza una decisión de producto con una decisión de código.
4. **Aplicar y verificar:** rama con clave Jira, commits claros, pruebas y PR revisado.
5. **Integrar y conservar evidencia:** integrar en `main`; enlazar issue/PR/commit y actualizar documentos, versión o línea base si aplica.

Los cambios urgentes siguen un `hotfix/<CGB-ID>-<resumen>` y requieren el mismo registro, revisión independiente y comprobación. La urgencia no justifica credenciales en Git, force-push ni pérdida de trazabilidad.

## Reconstrucción de una versión

Desde un clon limpio, revisar el SHA/tag solicitado y seguir el README del proyecto. Instalar dependencias con `npm ci`, configurar variables desde `.env.example` con valores propios del entorno y ejecutar los comandos de verificación indicados en la entrega. La URL de base de datos y cualquier secreto se obtienen del almacén seguro; nunca de un issue, commit o documento público.

## Entorno de despliegue

El entorno de destino es un VPS con Dokploy. Tiene activado el despliegue automático desde GitHub (configurado en el panel de Dokploy): al integrar en `main`, construye con Nixpacks según `nixpacks.toml` y publica la versión. La base de datos es MongoDB Atlas.

- Las variables de `.env.example` se definen en Dokploy, con sus valores fuera de Git. En producción: `AUTH_SECRET` de al menos 32 bytes, `APP_URL` con `https` y `TRUST_PROXY="true"`.
- El despliegue no aplica cambios de esquema. `npx prisma db push` se ejecuta aparte, con autorización del administrador, y se registra en la validación de la historia.
- El despliegue no espera a la CI de `main`, y la protección de la rama no exige todavía los trabajos de GitHub Actions: quien revisa comprueba que estén en verde antes de integrar.
- Para retirar un cambio se integra un PR que lo revierta.

Pendiente: registrar la URL pública y comprobar la versión desplegada (inicio de sesión, cabeceras y variables). La explicación completa está en el informe final, sección «Despliegue continuo con Dokploy».
