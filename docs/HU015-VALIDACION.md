# HU-015 / CGB-71 — Consultar avance y reportes de colaboradores

## Estado

Rama `feature/CGB-71-consultar-reportes-colaboradores`, actualizada desde `origin/main`.

## Subtareas verificadas

- CGB-72: pruebas automáticas de aceptación BDD y casos límite.
- CGB-73: API de métricas, filtros, persistencia de lectura y exportación CSV.
- CGB-74: dashboard, filtros, tabla paginada, expediente, estilos responsivos y documento de trazabilidad.
- CGB-75: verificación técnica, riesgos, RNF y preparación de integración.

## Criterios de aceptación

| Criterio | Evidencia técnica | Estado |
|---|---|---|
| CA-01 KPIs | `tests/reportes.test.mjs:103-109`, cálculo en `src/lib/reportes.ts` y KPI en `/admin/reportes` | Comprobado en pruebas e interfaz; falta datos reales |
| CA-02 Filtros | `tests/reportes.test.mjs`, consulta `?areaId`, `?puestoId`, `?desde` y `?hasta` | Comprobado: periodo, fronteras Lima y métricas recalculadas; falta Atlas |
| CA-03 Expediente | `tests/reportes.test.mjs:122-129`, modal en `src/app/admin/reportes/page.tsx` | Comprobado en pruebas e interfaz; falta recorrido manual |
| CA-04 CSV | `tests/reportes.test.mjs:131-137`, `generarCsvReporte` y `formato=csv` | Comprobado con descarga simulada por HTTP; falta descarga en navegador |

## Casos límite y seguridad

- Nota exactamente 70 no se marca en riesgo; 69 sí.
- Avance 100 % sin nota baja no queda en riesgo salvo que una nota esté por debajo de 70.
- Fechas requieren `AAAA-MM-DD`, fecha existente y rango no invertido.
- Sin sesión: 401; colaborador: 403; administrador: acceso permitido.

## Diseño y arquitectura

La decisión por capas y la trazabilidad están en `docs/HU015-DISENO-Y-TRAZABILIDAD.md`. No modifica `prisma/schema.prisma`, solo lee relaciones existentes con Prisma.

## RNF

- RNF-001 Responsive: filtros, KPI, tabla y modal tienen estilos móviles.
- RNF-002 Español: interfaz y mensajes en español.
- RNF-005 Acceso interno: sesión y rol administrador en el endpoint.
- RNF-007 Minimización de datos: solo datos necesarios para supervisión.
- RNF-008 Consistencia visual: componentes y tokens existentes de CGB.
- RNF-010 Integridad: operación de solo lectura.

## Riesgos

- R07 (15, Alto): acceso por área. Mitigado por sesión/rol y prueba 401/403; falta aislamiento real por área contra Atlas.
- R09 (15, Alto): dependencia de MongoDB Atlas. Sin escrituras nuevas, pero requiere prueba real y plan de respaldo existente del equipo.
- R15 (15, Alto): datos personales. Pendiente aprobación del PO de finalidad, consentimiento y aviso.
- R16 (8, Medio): uso sancionador del progreso. Pendiente comunicar la finalidad preventiva y que no se usa para sancionar.

## Evidencia técnica ejecutada

La última ejecución se registró el 22 de diciembre de 2026 sobre el SHA final de la rama:

- `npm ci`: instalación limpia completada.
- `npm test`: 273 pruebas aprobadas, 0 fallos.
- `npm run lint`: aprobado sin errores ni advertencias.
- `npm run build`: compilación y TypeScript aprobados; `/admin/reportes` y `/api/reportes/metres` generados.

## Evidencia pendiente y decisiones

No se afirma aceptación manual ni E2E automatizado. Antes de aprobar se requiere:

1. Abrir `/admin/reportes` con datos reales de MongoDB Atlas.
2. Comparar KPI, filtros y expediente con fuente de datos.
3. Descargar y revisar el CSV en navegador.
4. Revisar móvil y teclado, incluyendo Escape en el expediente.
5. Decidir finalidad, consentimiento y límites de uso del progreso con el PO (R15/R16).
6. Crear PR hacia `main`, obtener CI verde y revisión de otra persona.

## Uso de IA

GitHub Copilot propuso la separación por capas, los cálculos, filtros, CSV, pruebas y documentación. Se revisaron los archivos modificados y se validaron con npm test, lint y build. No se afirma revisión humana ni aprobación externa.

## Cambios recientes

- El periodo seleccionado recalcula tasa, progreso individual, promedio de notas y actividad incluida.
- Los límites del periodo usan Lima UTC-5: inicio 00:00 y fin 23:59:59.999.
- `/admin/reportes` quedó enlazada desde el panel administrativo de capacitaciones.

## Notas de Pruebas Históricas

- Estado histórico al corte: las finalizaciones anteriores al periodo se conservan como completadas al final de `hasta`.
- Promedio por periodo: notas enviadas fuera de `desde`–`hasta` quedan excluidas.

## Verificación y correcciones del 23/12/2026

Aplicación compilada y levantada en local contra una base temporal de Atlas con datos ficticios (no la base real). No es una comprobación en producción.

- **RNF-001:** a 360 px la página de reportes se desbordaba 366 px: el texto `.sr-only` de la tabla escapaba del scroll horizontal. Corregido con `position: relative` en `.reporte-tabla-wrap`; regresión en `tests/reportes.test.mjs`.
- Recorrido en Edge: expediente, filtro por área y descarga del CSV con el botón.
