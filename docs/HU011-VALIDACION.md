# HU-011 / CGB-51 — Mi Onboarding

## Estado

Rama nueva `feature/CGB-51-mi-onboarding-v2` creada desde `origin/main` después de integrar CGB-41 y CGB-46.

## Alcance implementado

- Presenta el panel personal `/colaborador` con ruta, avance, estados y enlace de continuidad.
- Expone únicamente la consulta `GET /api/colaborador/mi-onboarding`.
- Lee la ruta asignada desde `user.colaborador.rutaOnboarding`, no desde campos duplicados en `User` o `RutaOnboarding`.
- Usa el progreso existente de HU-012 mediante `ProgresoCapacitacion`; no crea una segunda API de escritura ni un visor nuevo.
- Recupera `src/app/globals.css` desde `main` y añade solamente los estilos de `onboarding-panel`.

## Criterios verificables

| Criterio | Verificación | Estado |
|---|---|---|
| CA-01 y CA-02 | Ruta vacía, orden, estados y porcentaje sobre la ruta asignada | Pruebas de dominio en `tests/mi-onboarding.test.mjs` |
| CA-03 | Continuar usa el último avance y una ruta completa no ofrece continuación | Prueba de dominio |
| CA-04 | Sin sesión responde 401 y una sesión solo consulta su propio usuario | Prueba de API |
| CA-05 | Presentación actualiza estados y accesibilidad del progreso | Inspección pendiente del panel integrado |

## RNF aplicables

| RNF | Verificación |
|---|---|
| RNF-001 Responsive | Estilos móviles agregados para el panel; revisión visual pendiente |
| RNF-002 Español | Textos e estados visibles en español |
| RNF-005 Acceso interno | Endpoint exige sesión de colaborador; prueba 401 |
| RNF-007 Privacidad | Cada consulta usa el usuario de la sesión; prueba con dos colaboradores |
| RNF-008 Consistencia visual | Estilos CGB existentes y panel integrado en `/colaborador` |
| RNF-010 Integridad | Reutiliza relaciones y progresos existentes de Prisma; no escribe pasos ni rutas |

## Evidencia técnica

- Prueba específica: `npx tsx --test tests/mi-onboarding.test.mjs` — 6/6 aprobadas.
- Pruebas completas, lint, TypeScript y build deben ejecutarse antes de publicar el PR nuevo.

## Evidencia real pendiente

No se afirma un recorrido end-to-end real.

Antes de declarar CGB-51 terminado se necesita:

- Registrar y activar un colaborador real de prueba mediante CGB-41/CGB-46.
- Asignarle una ruta real con pasos y capacitaciones.
- Abrir `/colaborador` con esa sesión y verificar ruta, avance, reanudación y cierre al 100 %.
- Confirmar aislamiento entre dos colaboradores.
- Limpiar los datos temporales y conservar capturas sin secretos ni datos personales.

## Dependencias

- CGB-41 aporta `Colaborador.rutaOnboardingId` y el registro del colaborador.
- CGB-46 aporta la activación y sesión de colaborador.
- CGB-56 aporta el almacenamiento y consulta del avance mediante `ProgresoCapacitacion`.

## Uso de IA

GitHub Copilot ayudó a reconstruir el alcance desde `origin/main`, corregir la fuente de ruta y eliminar duplicaciones. Las decisiones de alcance requieren revisión humana y aceptación del responsable de la historia.
