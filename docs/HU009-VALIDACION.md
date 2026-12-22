# HU-009 / CGB-41 — Registrar colaboradores e invitarlos

## Estado al 21 de diciembre de 2026

**PR #18 abierto hacia `main`; todavía no está integrado.**

### Diseño por capas

- `src/lib/colaboradores.ts`: dominio puro, validaciones y generación segura de invitación.
- `src/lib/repositorio-colaboradores.ts`: acceso Prisma y persistencia.
- `src/lib/servicio-colaboradores.ts`: casos de uso sin HTTP.
- `src/lib/controlador-colaboradores.ts`: traduce autenticación, lote y errores HTTP.
- `src/app/api/colaboradores/route.ts`: fachada delgada GET/POST.

HU-009 crea la cuenta pendiente y envía la invitación. La página `/activar-cuenta` y la validación, consumo del token y definición de contraseña pertenecen a CGB-46.

### Decisiones aplicadas

- Se capturan únicamente nombre, correo institucional y puesto.
- Vigencia de invitación: 48 horas.
- Solo `ADMINISTRADOR` registra colaboradores.
- La ruta activa se obtiene desde `PuestoTrabajo.rutas` usando `RutaOnboarding.puestoId`.
- CGB-41 conserva el modelo `Colaborador`; CGB-46 es responsable de activar la cuenta y consumir el token.

### RNF aplicados

| RNF | Requisito | Verificación |
|---|---|---|
| RNF-005 | Seguridad de acceso interno | `exigirGestorColaboradores` limita GET/POST a `ADMINISTRADOR`; `tests/colaboradores-api.test.mjs` verifica 401/403 y rechazo de origen ajeno. |
| RNF-006 | Protección de credenciales, parcial en CGB-41 | El token se genera aleatoriamente, se guarda como SHA-256 con expiración y no se devuelve en la API. Su validación y consumo corresponden a CGB-46. |
| RNF-007 | Minimización de datos personales | El registro solicita nombre, correo institucional y puesto. |
| RNF-010 | Integridad y persistencia | Prisma con relaciones oficiales; revertir registro elimina usuario y colaborador ante fallo de correo. |

## Evidencia automática

- `npm test`: **146 pruebas aprobadas, 0 fallos**.
- `npm run lint`: correcto.
- `npx next typegen` y `npx tsc --noEmit`: correctos.
- `DATABASE_URL=mongodb://localhost:27017/cgb_academy npx prisma validate`: esquema válido.
- `npm run build`: correcto; Prisma Client se generó durante el build.
- `git diff --check`: sin errores.

La URL y las demás variables del build fueron ficticias; no se conectó a Atlas. Las pruebas usan dobles de Prisma y correo, por lo que no sustituyen una invitación real con Resend.

## Prisma y MongoDB Atlas

`Colaborador.email` declara `@unique`, por lo que Prisma administra un índice único para evitar correos duplicados en la colección `colaboradores`. En un entorno autorizado, la sincronización del esquema se realiza con `npx prisma db push` y luego `npx prisma generate`. Antes de aplicarlo en la base compartida, el administrador debe revisar el diff, los datos existentes y los posibles duplicados. Esta validación no afirma que el esquema de CGB-41 se haya aplicado a Atlas.

## Evidencia visual pendiente

Las capturas anteriores se retiraron porque mostraban un formulario obsoleto y un registro fallido o aún en curso. No se presentan como evidencia de aceptación. Se requieren capturas nuevas del registro y del correo una vez que exista un intento exitoso con el entorno autorizado.

## Evidencia real pendiente

- [ ] Registrar datos temporales en MongoDB Atlas y eliminarlos al finalizar.
- [ ] Confirmar persistencia de hash SHA-256 y expiración.
- [ ] Confirmar que no exista `enlaceActivacion` en MongoDB.
- [ ] Enviar una invitación real mediante Resend.
- [ ] Confirmar recepción del correo real y que el enlace apunta a `/activar-cuenta?token=...`.
- [ ] Verificar en Atlas el hash, la expiración, el índice único y la limpieza de los datos temporales.
- [ ] Registrar la activación real como evidencia separada de CGB-46.

## Decisiones externas pendientes

- Obtener aprobación de revisión por pares en el PR #18.
- Completar la prueba real con Resend y Atlas; no se afirma que haya ocurrido.

## Seguridad

- El token no se persiste en texto plano ni como enlace completo.
- MongoDB conserva solo hash SHA-256 y expiración.
- El enlace completo existe solo en memoria y en el correo.
- CGB-41 no valida ni consume el token; esa operación pertenece a CGB-46.
- La API no expone el token ni el enlace de activación.

## Uso de IA

- Herramienta utilizada: GitHub Copilot.
- Uso: integración CGB-31/CGB-36, corrección de conflictos, documentación y validaciones.
- Validación humana pendiente: correo real con Resend/Atlas y revisión independiente del PR.

## Intento parcial de aceptación real del 18 de noviembre de 2026

Se inició la aplicación local con la configuración privada existente y se realizó una revisión desde el navegador sobre MongoDB Atlas.

### Evidencia obtenida

- `/admin/organizacion`: se creó temporalmente el área ficticia `Prueba CGB41` y el puesto ficticio compatible con Prisma.
- `/admin/rutas`: se creó la ruta ficticia `Ruta CGB41 Temporal`, se agregó una capacitación y se activó.
- `/admin/colaboradores`: se abrió el formulario con el puesto activo disponible y se realizaron pruebas de registro con datos ficticios.
- Se comprobaron visualmente filtros, tabla vacía, formulario individual y mensajes de error.

Las capturas de ese intento se retiraron del PR porque mostraban datos de un formulario obsoleto y no acreditaban un registro exitoso.

### Hallazgos reales

- La aplicación consultó Atlas y creó registros temporales para preparar el intento.
- Se encontró una incompatibilidad durante la preparación: existía un modelo legado de puestos en la colección `puestos`, mientras el modelo Prisma vigente usa `puestos_trabajo`.
- Al usar un puesto creado por Prisma y una ruta activa, el intento de registro no pudo completar el envío porque `RESEND_API_KEY` no está configurado en el entorno.
- El sistema mostró de forma segura el error `No pudimos registrar al colaborador` o el fallo específico de correo, sin exponer token ni enlace.
- El intento no confirmó CA-03: no había `RESEND_API_KEY` disponible.
- No se confirmó recepción de un correo ni una activación real. Este intento no constituye aceptación end-to-end.

### Limpieza

Se eliminaron los registros temporales creados durante la revisión:

- Área `Prueba CGB41`.
- Puestos temporales asociados.
- Ruta `Ruta CGB41 Temporal` y sus pasos.
- Colaboradores y cuentas temporales.

Comprobación posterior: 0 áreas, 0 puestos, 0 colaboradores temporales y 2 usuarios base originales. Las 4 rutas base no fueron modificadas permanentemente.