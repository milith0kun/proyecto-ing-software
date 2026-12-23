# Guía de revisión complementaria — Pruebas, integración continua y riesgos

**Estado:** propuesta del 21/12/2026; vigente al fusionarse en `main` por PR revisado.
**Alcance:** completa [`GUIA_DE_REVISION.md`](GUIA_DE_REVISION.md) con los **tres documentos de clase más recientes**. Se aplica a **cualquier** historia de usuario (HU) o tarea que llegue a revisión, con el mismo esquema que ya usa la guía principal (autor/revisor, estados, plantilla de informe y veredicto). No se escribe una guía por historia.
**Fuentes:** tres documentos de clase de Ingeniería de Software I, citados por lámina (el número es el de la página del PDF):

| Sigla | Documento | Láminas | Qué aporta a la revisión |
|---|---|---|---|
| **PRU** | `Diapos/7_Pruebas_de_Software.pdf` | 80 | Qué demuestra una prueba; verificación y validación; niveles (unidad, integración, sistema, aceptación); diseño de casos (equivalencia, valores límite, tablas de decisión, caja blanca); AAA, assertions, fixtures, FIRST; stubs y mocks; regresión; TDD; *code smells*, refactor y deuda técnica |
| **CI** | `Diapos/8_Integracion_Continua.pdf` | 42 | Integración frecuente, build y pruebas automáticas, feedback rápido; workflow (trigger, job, step, runner, artefacto); logs; buenas prácticas y qué evitar |
| **RIE** | `Diapos/8. Gestión de riesgos.pdf` | 14 | Riesgo, categorías, proceso (identificar, analizar, planificar, supervisar), probabilidad y efecto, regla 80-20, prevención, minimización, contingencia y supervisión continua |

**Nota sobre las fuentes (21/12/2026):** estos tres PDF son copias locales del equipo y **no están versionados en `main`** (en `Diapos/` solo están las diapositivas 1 a 4 y la presentación del proyecto; tampoco las de Diseño y Arquitectura que cita la guía principal). Por eso la guía cita número de lámina y reproduce lo que cada una exige. Los ejemplos de las láminas están en Java, JUnit y Maven; el proyecto usa TypeScript, `node:test` y npm (sección 3): se revisa el **principio**, no la herramienta.

Esta guía no sustituye a [`FLUJO_DE_TRABAJO.md`](FLUJO_DE_TRABAJO.md), [`definition-of-done.md`](definition-of-done.md) ni [`REQUISITOS_APLICADOS.md`](REQUISITOS_APLICADOS.md); los aplica en el momento de revisar. Si hay contradicción, manda el documento canónico y se corrige esta guía.

## 1. Cómo se usa

La revisión de una HU recorre ahora **siete listas**: GC, REQ, DIS y ARQ (guía principal, secciones 4 a 7) y PRU, CI y RIE (esta guía, secciones 4 a 6). Se emite **un solo informe**, con la plantilla de la sección 3 de la guía principal, que ya incluye los apartados 5, 6 y 7.

1. **Ubicar la evidencia real** de pruebas, CI y riesgos de la HU: comandos ejecutados ese día sobre el SHA publicado, la ejecución de Actions enlazada y el registro de riesgos (sección 2 y sección 10).
2. **Recorrer las listas PRU (sección 4), CI (sección 5) y RIE (sección 6)** punto por punto y citar la lámina de las matrices (sección 11). Cada punto termina con un estado y un «dónde».
3. **Separar responsables** con la columna *Resp.*: 👤 autor, 🔍 revisor, PO. Las filas 👤 van a la tabla del autor y las 🔍 a la tabla «Tú»; las del PO se anotan en «Equipo» o en «Decisiones del PO pendientes».
4. **Emitir el informe** con los apartados 5 🧪 Pruebas, 6 ⚙️ Integración continua y 7 🛡️ Gestión de riesgos y las tres filas nuevas de «Resumen del estado» (sección 7).
5. **Dar el veredicto** con la sección 8 de la guía principal más los bloqueantes y no bloqueantes nuevos de la sección 8 de esta guía.

### Regla de evidencia (vale para las tres listas)

- Solo cuenta lo que se ejecutó o se abrió **ese día**. Un resultado de pruebas sin comando, fecha y SHA baja a ⏳.
- El propio curso rotula como **históricas** las capturas de JUnit 4 (PRU 46) y como **simulada** la ejecución exitosa de CI (CI 35): sirven para entender, **no** como evidencia de este proyecto.
- Pruebas verdes, CI verde o cobertura alta **no** prueban ausencia de errores (PRU 7, 11; CI 10, 35, 39). El informe dice qué se probó, a qué nivel y qué no se probó.
- Un riesgo se evalúa con datos o hechos nombrados; si no hay dato, se rotula como **hipótesis** (como pide REQ-12).
- Un asistente de IA puede preparar el informe, pero **no aprueba, fusiona ni mueve Jira** sin instrucción explícita de la persona responsable (guía principal, secciones 1 y 1.1).

## 2. Qué debe llevar ahora toda HU

Amplía la sección 11.0 de la guía principal («Paquete mínimo que toda HU debe llevar»). El autor lo revisa **antes de abrir el PR**; el revisor lo comprueba al revisar.

| Artefacto | Contenido obligatorio | Dónde vive | Lista |
|---|---|---|---|
| **Casos de prueba diseñados** | Por criterio: entrada, precondición, acción y resultado esperado tomado del requisito; clases de equivalencia, valores límite y, si hay combinaciones de condiciones, tabla de decisión | `docs/HU0nn-VALIDACION.md` y `tests/` | PRU-01 a PRU-06 |
| **Trazabilidad criterio ↔ prueba** | Cada criterio apunta a su(s) prueba(s) y cada prueba nombra su criterio (`HU-0nn CA-nn …`) | Nombres en `tests/`, `docs/HU0nn-DISENO-Y-TRAZABILIDAD.md` | PRU-02 |
| **Pruebas por nivel** | Unidad (reglas de dominio), integración (ruta + servicio + repositorio, con los dobles declarados) y aceptación o E2E (manual o automatizado, declarado como tal) | `tests/`, `docs/evidencias-hu0nn/` | PRU-07 a PRU-10 |
| **Pruebas confiables** | AAA, assertions del requisito, datos de prueba propios, independientes entre sí, sin intermitencias, sin correo, red ni datos reales | `tests/` | PRU-12 a PRU-20 |
| **Ciclo TDD y regresión** | Prueba que falla primero (RED), implementación mínima (GREEN), refactor con pruebas verdes antes y después; cada defecto corregido deja su prueba | `git log`, subtareas de Jira | PRU-22, PRU-23 |
| **Evidencia real de pruebas** | Comando, fecha, SHA y salida de la ejecución; nunca capturas ajenas, históricas o simuladas | PR y `docs/HU0nn-VALIDACION.md` | PRU-21 |
| **CI sobre el último SHA** | Enlace a la ejecución de Actions con los tres checks en verde (Lint y pruebas, Build, Seguridad); ninguno rojo, cancelado, pendiente ni ausente | PR → Checks | CI-12, CI-15 |
| **Cambios al workflow** | Si la HU toca `.github/workflows/`: motivo, permisos mínimos, versiones, ejecución real de prueba y sin debilitar controles | PR, `docs/configuracion.md` | CI-08, CI-09, CI-16 |
| **Riesgos de la HU** | Riesgos que introduce o toca, con probabilidad, efecto, nivel, estrategia, responsable y riesgo residual | PR y registro de riesgos (Anexo A) | RIE-01 a RIE-12, RIE-16 |
| **Riesgos éticos y legales verificables** | Privacidad, consentimiento, uso del progreso, accesibilidad o derechos de autor como criterio de aceptación con prueba o evidencia | Jira y `tests/` | RIE-13 |

## 3. Del ejemplo de la lámina al proyecto

Las láminas explican con Java, JUnit 5, Maven y GitHub Actions. En CGB Academy el equivalente es el siguiente; el revisor comprueba el **principio** y no exige la herramienta de la lámina.

| En las láminas | En CGB Academy | Nota para la revisión |
|---|---|---|
| `@Test`, JUnit 5 | `test()` y `t.test()` de `node:test` en `tests/*.test.mjs` | Un archivo por tema; `describe` o `test` agrupan |
| `assertEquals`, `assertTrue`, `assertThrows` | `assert.equal`, `assert.ok`, `assert.throws` y `assert.rejects` de `node:assert/strict`; `assert.deepEqual` para objetos | Se comprueba el valor del requisito (PRU-13) |
| `@BeforeEach` (fixtures) | `beforeEach` de `node:test` o la preparación al inicio de cada prueba | Los dobles se reinician en cada prueba (PRU-14, PRU-17) |
| `@ParameterizedTest` | Arreglo de casos y un `test` por caso con el nombre del caso | Una fila de datos = un caso con nombre (PRU-15) |
| `@Disabled`, `-DskipTests` | `test.skip`, `.only`, `todo`, `continue-on-error`, `\|\| true` | Prohibidos sin razón, fecha y dueño (CI-08) |
| Suite de pruebas | `npm test` = `tsx --test tests/*.test.mjs` | Toda la suite corre en la CI (CI-03) |
| Stub y mock (Mockito) | Sustitución en memoria de métodos de Prisma (`prisma.area.findMany = async …`) o funciones inyectadas | Se declara qué se sustituye y qué queda sin probar (PRU-08, PRU-20) |
| `RepositorioMemoria` (integración sin mock) | Repositorio o doble en memoria que implementa el mismo contrato | Integración real contra la base solo con evidencia manual en Atlas |
| `mvn test`, `mvn -B clean verify` | `npm test`; en la CI `npm ci` + `npm run lint` + `npm test` + `npm run build` | Equivalen a los tres jobs del workflow |
| `pom.xml` | `package.json` + `package-lock.json` (`npm ci`) | No se agrega otro gestor de paquetes |
| `setup-java@v6` con `cache: maven` | `actions/setup-node@v4` con `node-version: 22` y `cache: npm` | CI-07 |
| `surefire-reports` (artefacto) | Salida de `node:test` en el log; reporte como artefacto solo si se necesita | Hoy el workflow no sube artefactos (sección 10) |
| JaCoCo (cobertura) | `npx tsx --test --experimental-test-coverage tests/<archivo>.test.mjs` (verificado en local con Node 25; la CI usa Node 22 y **no mide cobertura**) | PRU-11 |
| Gherkin con Cucumber | Nombres «Dado/Cuando/Entonces» en las pruebas; sin herramienta el Gherkin no se ejecuta | PRU-12 |
| Jenkins o GitLab CI | GitHub Actions: CI como servicio, sin servidor propio | CI-07 |
| `stages` de GitLab | `jobs` y `needs` de Actions | CI-06 |
| Pruebas E2E con navegador | No hay E2E automatizado en el proyecto; la aceptación real es manual contra Atlas con capturas (`docs/evidencias-hu0nn/`) | PRU-09: se declara como manual |

## 4. Lista PRU — Pruebas de software

Fuente: `7_Pruebas_de_Software.pdf` (80 láminas). Responsables: 👤 autor · 🔍 revisor · PO. Los puntos se agrupan así: PRU-01 a PRU-06 miden el **diseño de los casos**; PRU-07 a PRU-11, los **niveles** de prueba; PRU-12 a PRU-20, la **calidad** de las pruebas; PRU-21 a PRU-25, la **evidencia, el ciclo de trabajo y la honestidad** del resultado.

| # | Punto | Qué se comprueba | Cómo / dónde | Resp. | Lámina |
|---|---|---|---|---|---|
| PRU-01 | Criterio → caso con oráculo | Cada criterio de aceptación tiene al menos un caso con **entrada, precondición, acción y resultado esperado**; el resultado esperado sale del requisito, no de lo que ya devuelve el código | `docs/HU0nn-VALIDACION.md`, `tests/` | 👤 | 13, 26, 35, 73 |
| PRU-02 | Trazabilidad criterio ↔ prueba | Requisito → criterio → caso → prueba, enlazados en ambos sentidos: la prueba nombra su criterio (`HU-0nn CA-nn …`); no hay criterio sin prueba ni prueba sin criterio | Nombres en `tests/`; tabla de `HU0nn-DISENO-Y-TRAZABILIDAD.md` | 👤 | 35 |
| PRU-03 | Clases de equivalencia | Las entradas se agrupan en clases válidas e inválidas con un representante por clase (por ejemplo unidad, ámbito, estado, rol); no se repiten 30 valores equivalentes ni queda una clase sin caso | `tests/` | 👤 | 27, 28 |
| PRU-04 | Valores límite | Toda regla con umbral (mínimo, máximo, rango, plazo, cantidad de intentos, `<` frente a `<=`) tiene casos **en el límite, justo debajo y justo encima** | `tests/`; reglas en `src/lib/` | 👤 / 🔍 | 14, 29, 30, 36, 37, 74 |
| PRU-05 | Tablas de decisión | Si el resultado depende de combinar condiciones (por ejemplo rol × propietario × estado × ámbito), hay una tabla con una regla por columna y un caso por regla | `docs/HU0nn-VALIDACION.md` | 👤 | 31, 32 |
| PRU-06 | Casos inválidos sin efectos | Entradas vacías, nulas, fuera de rango, con formato erróneo o duplicadas se rechazan con el código y el mensaje acordados **y sin escribir datos**; se prueban −1, 0 y el exceso (reto del factorial) | `tests/` (en API: afirmar que no se llamó a la escritura) | 👤 | 5, 6, 27, 28, 29, 30 |
| PRU-07 | Nivel unidad | Las reglas de dominio (`src/lib/<dominio>.ts`) se prueban aisladas: sin red, sin base de datos, sin reloj real; rápidas | `tests/<dominio>.test.mjs` | 👤 | 16, 17, 18 |
| PRU-08 | Nivel integración | La colaboración ruta ↔ servicio ↔ repositorio se prueba con el colaborador real cuando se puede; si se sustituye Prisma, se declara qué se sustituyó y qué queda sin probar (la base real) | `tests/*-api.test.mjs`, `tests/*-integracion.test.mjs` | 👤 | 16, 19, 20, 58 |
| PRU-09 | Sistema, E2E y aceptación | Cada criterio tiene un recorrido completo comprobado (navegador o HTTP) y la **validación** del PO o de quien representa a la persona usuaria; si es manual, se declara «manual» con pasos, fecha y entorno | `docs/evidencias-hu0nn/`, `docs/HU0nn-VALIDACION.md` | 👤 / PO | 15, 16, 21, 22, 23, 24 |
| PRU-10 | Nivel adecuado y pirámide | Cada criterio se prueba en el nivel más barato que lo demuestra; la pirámide orienta (muchas pruebas rápidas de unidad, menos de integración, pocas de sistema) pero **no fija proporciones obligatorias**; un E2E no reemplaza a las unitarias ni se declara «integrado» sin integración | Conteo de `tests/` por nivel | 👤 / 🔍 | 10, 16, 23, 24 |
| PRU-11 | Caja blanca: ramas | Las ramas (`if/else`, `switch`, retornos tempranos, `catch`) de la regla nueva están ejercitadas; la cobertura de sentencias no basta, se mira la de ramas | `npx tsx --test --experimental-test-coverage tests/<archivo>.test.mjs` (local) | 👤 | 33, 34 |
| PRU-12 | Estructura AAA y GWT | Cada prueba prepara, actúa y verifica (*Arrange–Act–Assert*); un comportamiento por prueba; el nombre dice condición y resultado; Dado/Cuando/Entonces es redacción: sin herramienta el Gherkin no se ejecuta | `tests/` | 👤 | 40, 42, 43, 44, 45 |
| PRU-13 | Assertions con sentido | Las afirmaciones comprueban el valor, estado, código o mensaje que pide el criterio; no basta «no lanzó error» ni `assert.ok(true)` | `assert.*` en `tests/` | 👤 / 🔍 | 26, 47 |
| PRU-14 | Fixtures y datos de prueba | Los datos se crean en cada prueba o en `beforeEach`, están versionados, son ficticios y no dependen de lo que haya en Atlas | `tests/`, `prisma/` | 👤 | 48 |
| PRU-15 | Suites y parametrización | Los casos repetitivos se escriben como tabla de casos (un `test` por caso, con nombre); `npm test` ejecuta toda la suite; sin nombres duplicados | `tests/*.test.mjs`, `package.json` | 👤 | 27, 28, 39, 49 |
| PRU-16 | FIRST | Las pruebas son **R**ápidas, **I**ndependientes, **R**epetibles, **A**uto-verificables y **O**portunas (escritas junto al código): corren en segundos y dan el mismo resultado cada vez | `npm test` dos veces; duración de la suite | 👤 / 🔍 | 50 |
| PRU-17 | Independencia | Ninguna prueba depende del estado que dejó otra: sin variables de módulo mutadas, sin dobles de Prisma que sobrevivan a la prueba, sin orden implícito; el archivo pasa solo y en conjunto | `npx tsx --test tests/<archivo>.test.mjs` y `npm test` | 👤 | 51, 52, 53, 54 |
| PRU-18 | Pruebas intermitentes | Ninguna prueba depende de hora, azar, orden, red, estado compartido o esperas arbitrarias (se sincroniza con un evento observable o se controla el tiempo); la que falla a veces se aísla y se corrige, no se reintenta hasta que pase | Historial de Actions: `gh run list --branch <rama>` | 👤 / 🔍 | 55 |
| PRU-19 | Testabilidad | El diseño permite probar la regla sin servicios externos: dependencias por parámetro, reglas fuera de la ruta y de la interfaz | `src/lib/`, `tests/` | 👤 | 56 |
| PRU-20 | Aislamiento: stubs, mocks y entorno | Stub para entradas indirectas, mock para verificar interacciones; el doble no reemplaza la prueba de integración; **ninguna prueba puede enviar correo, escribir en una base real ni tocar servicios reales** (lección de la lámina 8: aislar destinatarios y servicios de prueba, controlar el envío y poder detectarlo) | `tests/`, `.env.example` | 👤 / 🔍 | 8, 57, 58 |
| PRU-21 | Evidencia real y reproducible | Todo resultado citado trae comando, fecha, SHA y salida de una ejecución real que el revisor reproduce; no se pegan capturas ajenas, históricas ni simuladas | PR, `docs/HU0nn-VALIDACION.md`, salida del comando | 👤 / 🔍 | 21, 22, 46 |
| PRU-22 | Regresión | Todo defecto corregido deja primero una prueba que lo reproduce (falla), luego el arreglo (pasa), y la prueba se queda en la suite; los cambios sobre código existente ejecutan la suite completa | `git log` de la rama, `tests/` | 👤 | 59, 74, 75, 76 |
| PRU-23 | Ciclo TDD | El historial o las subtareas muestran RED → GREEN → REFACTOR: prueba que falla primero, el mínimo código para pasar, refactor con pruebas verdes; se declaran los límites del TDD | `git log --oneline`, subtareas de Jira | 👤 | 61, 62, 63, 64, 65, 66, 67, 68 |
| PRU-24 | *Code smells*, refactor y deuda | Los *code smells* del diff se identifican; el refactor no cambia la conducta (mismas pruebas antes y después); la deuda aceptada queda registrada con dueño y fecha | PR, Jira | 👤 / 🔍 | 70, 71, 72 |
| PRU-25 | Alcance honesto de las pruebas | El informe dice qué se probó, en qué nivel y qué **no** se probó; nunca «sin errores», «cubierto» o «validado» por pruebas verdes o cobertura alta | Informe y PR | 🔍 / 👤 | 4, 7, 11, 33, 59, 76, 77 |

## 5. Lista CI — Integración continua

Fuente: `8_Integracion_Continua.pdf` (42 láminas). Responsables: 👤 autor · 🔍 revisor. El workflow del proyecto es [`.github/workflows/ci.yml`](../.github/workflows/ci.yml); su estado a 21/12/2026 está en la sección 10.

| # | Punto | Qué se comprueba | Cómo / dónde | Resp. | Lámina |
|---|---|---|---|---|---|
| CI-01 | Integración frecuente y cambios pequeños | La rama es corta y el PR es pequeño (una historia, un propósito); se integra a `main` seguido; no se acumulan ramas grandes ni «la integración al final» | `git log --oneline origin/main..<rama>`, `git diff --stat origin/main...<rama>`, fecha del primer commit | 👤 | 8, 9, 10, 37 |
| CI-02 | Build reproducible desde cero | `npm ci` y `npm run build` funcionan en un runner limpio con solo el lockfile; no dependen de la máquina del autor, de secretos ni de recursos de red inesperados (caso de las fuentes, CGB-80) | Job «Build» del PR | 🔍 / 👤 | 5, 10, 25, 28 |
| CI-03 | Pruebas automáticas en cada cambio | El workflow ejecuta `npm test` y `npm run lint` en cada PR y en cada push a `main`; compilar no equivale a pasar las pruebas | Job «Lint y pruebas»; `.github/workflows/ci.yml` | 🔍 | 6, 10, 26, 27, 28 |
| CI-04 | Feedback rápido y legible | El resultado llega en minutos y el fallo señala paso, prueba y motivo; la duración es razonable (referencia del run `50966416612`: Lint y pruebas y Build ≈ 1,5 min cada uno, Seguridad < 10 s) | Log del run | 🔍 | 10, 29, 36, 39 |
| CI-05 | Disparadores y recorrido del cambio | `on:` cubre `pull_request` hacia `main` y `push` a `main`; el recorrido commit → push → PR → workflow → feedback se cumple sin pasos manuales y la HU no deja cambios sin disparar el workflow | `ci.yml`, PR → Checks | 🔍 | 16, 17, 18, 19, 20 |
| CI-06 | Anatomía del workflow | Workflow, trigger, job, step, runner y artefacto bien usados; `needs` si un job depende de otro; no se copian `stages` de GitLab ni se confunde runner con step | `ci.yml` | 🔍 | 14, 22, 23, 24, 34 |
| CI-07 | Herramienta, runner y entorno fijo | CI como servicio (GitHub Actions) sin servidor propio; runner alojado (`ubuntu-latest`), Node con versión fija, `cache: npm`, acciones con versión mayor fijada; sin configuración local oculta | `ci.yml` | 🔍 / 👤 | 11, 12, 13, 14, 32, 33, 37 |
| CI-08 | No omitir ni silenciar controles | Sin `skip`, `only`, `todo`, `continue-on-error`, `\|\| true` ni `\|\| echo` que oculte un fallo de lint, pruebas o build; toda excepción tiene razón, fecha y dueño (hoy: la auditoría informativa, sección 10) | `git grep` de esos términos en `tests/` y `.github/` | 👤 / 🔍 | 37 |
| CI-09 | Permisos mínimos y sin secretos | `permissions: contents: read`; el YAML y los logs no contienen secretos; el build y las pruebas no requieren secretos | `ci.yml`, log del run | 🔍 / 👤 | 32, 33, 37 |
| CI-10 | YAML simple y mantenible | Pasos con nombre claro, un propósito por job, sin complejidad innecesaria; un comentario explica el porqué de lo no obvio | `ci.yml` | 👤 / 🔍 | 34, 37 |
| CI-11 | Logs y artefactos | Los logs permiten diagnosticar; si hace falta un reporte (cobertura, resultados) se guarda como artefacto; empaquetar no es un job de pruebas (hoy el workflow no sube artefactos) | Pestaña Actions del run | 🔍 | 22, 29 |
| CI-12 | Evidencia de ejecución real | El PR enlaza la ejecución real de Actions (URL y SHA) y, cuando el cambio toca la CI o una regla crítica, una ejecución **fallida provocada y corregida** que muestra que el check detecta; la captura «simulada» de las láminas no vale | PR → Checks → run | 👤 | 35, 36, 40 |
| CI-13 | El verde no prueba ausencia de defectos | Ningún criterio se da por cumplido solo por «CI en verde»: *Success* significa que los pasos terminaron bien, no que el producto esté libre de defectos; la revisión humana y la aceptación siguen | Informe | 🔍 | 10, 35, 39 |
| CI-14 | Qué hacer cuando falla | Ante un check rojo: se lee el log del paso, se corrige la causa con un commit que la enlaza y se espera la nueva ejecución; no se reintenta hasta verde ni se omite la prueba; una causa de infraestructura o intermitencia se registra | `gh run list --branch <rama>`, log | 👤 | 6, 36 |
| CI-15 | CI obligatoria y verde sobre el último SHA | Los tres checks (Lint y pruebas, Build, Seguridad) están en verde sobre el **último** SHA del PR; ninguno rojo, cancelado, pendiente ni ausente (una ejecución `cancelled` por concurrencia se sustituye por la del último push) | PR → Checks | 🔍 | 10, 36, 39 |
| CI-16 | Cambios al workflow revisados como código | Si la HU toca `.github/workflows/`: motivo, permisos mínimos, versiones, ejecución real de prueba y sin debilitar controles; el cambio queda documentado | PR, `docs/configuracion.md`, `docs/FLUJO_DE_TRABAJO.md` | 👤 / 🔍 | 31, 32, 33, 34 |

## 6. Lista RIE — Gestión de riesgos

Fuente: `8. Gestión de riesgos.pdf` (14 láminas). Responsables: 👤 autor · 🔍 revisor · PO. El registro de referencia del equipo (Laboratorio 9, R01–R18) está en el Anexo A; la HU lo **consulta y actualiza**, no lo reescribe.

| # | Punto | Qué se comprueba | Cómo / dónde | Resp. | Lámina |
|---|---|---|---|---|---|
| RIE-01 | Riesgo bien formulado | Se enuncia como condición → consecuencia: un problema **potencial**, con incertidumbre y pérdida; no se confunde con un defecto o una tarea que ya existe | Registro (Anexo A), PR | 👤 | 2 |
| RIE-02 | Identificación con lista de verificación | La HU recorrió las categorías de la lista (tecnológicos, personales, organizacionales, de herramientas, de requisitos y de estimación) y deja los riesgos potenciales que introduce o toca | PR, registro | 👤 | 5, 6, 7 |
| RIE-03 | Categoría | Cada riesgo está clasificado como del proyecto, del producto (técnico) o de negocio | Registro | 👤 | 3 |
| RIE-04 | Conocido, predecible o impredecible | Se distingue lo que ya se conoce o se puede anticipar de lo impredecible; lo predecible no se trata como sorpresa | Registro | 👤 / 🔍 | 4 |
| RIE-05 | Probabilidad | Tiene probabilidad estimada con la escala acordada (sección 6.1) y el hecho o dato que la sostiene | Registro | 👤 | 8, 9 |
| RIE-06 | Efecto | Tiene efecto estimado (catastrófico, serio, tolerable o insignificante, o 1 a 5) considerando seguridad, datos personales, plazo y costo | Registro | 👤 | 8, 9 |
| RIE-07 | Priorización | Los riesgos se ordenan por nivel (probabilidad × efecto) y se atiende primero la minoría que concentra la mayor parte del daño (regla 80-20) | Registro ordenado | 👤 / 🔍 | 5, 9, 10 |
| RIE-08 | Estrategia para los riesgos Crítico y Alto | Cada riesgo Crítico o Alto que la HU toca tiene estrategia de **prevención** (evitar) o de **minimización** (mitigar) | Registro, PR | 👤 | 11, 12 |
| RIE-09 | Plan de contingencia | Qué se hará si el riesgo ocurre: pasos, quién y cuándo (por ejemplo restaurar, revertir, rotar secretos, avisar a las personas afectadas) | Registro, `docs/` | 👤 / PO | 11, 12 |
| RIE-10 | Responsable, fecha y decisión | Cada riesgo tiene dueño y fecha de revisión; aceptar o transferir un riesgo Crítico o Alto requiere decisión registrada del PO | Registro, Jira | PO / 👤 | 12, 13 |
| RIE-11 | Medida verificable | La mitigación existe como tarea, criterio de aceptación, prueba o control real (por ejemplo una prueba de autorización por rol para el acceso indebido), no solo como frase | `tests/`, Jira, PR | 👤 / 🔍 | 11, 12 |
| RIE-12 | Registro actualizado y supervisión | El registro se revisa en cada revisión de sprint o PR relevante: si la probabilidad o el efecto cambiaron, se reevalúa y se fecha | Registro | 🔍 / PO | 5, 13 |
| RIE-13 | Riesgos éticos y legales como criterios | Privacidad y datos personales, consentimiento, uso del progreso, accesibilidad y derechos de autor tienen un criterio de aceptación **verificable** (prueba o evidencia), no solo texto en un documento | Jira, `tests/` | 👤 / PO | 3, 6 |
| RIE-14 | Riesgos ocurridos y pasos aplicados | Si un riesgo se materializó (por ejemplo vulnerabilidades en dependencias o un build que dependía de la red), se anota qué ocurrió, qué paso se aplicó y si funcionó | Registro, PR | 👤 / 🔍 | 13, 14 |
| RIE-15 | Información para análisis futuros | Lo aprendido se recopila (causa, cómo se detectó, costo, qué cambiaría) para la próxima identificación de riesgos | Registro, retrospectiva | 🔍 / PO | 14 |
| RIE-16 | Riesgo residual en el cierre | El PR declara el riesgo residual y las decisiones pendientes al cerrar la HU (la Definition of Done pide «riesgos, excepciones o decisiones pendientes, si existen») | PR; `docs/definition-of-done.md` | 👤 | 5, 13 |

### 6.1 Escalas para evaluar un riesgo

La lámina 8 define cinco rangos de probabilidad y cuatro efectos; el equipo ya usa en el Laboratorio 9 una escala de 1 a 5 con puntaje probabilidad × impacto. Esta guía los **alinea** (la equivalencia es **propuesta del equipo**, no viene del PDF) para que una HU pueda citar uno u otro:

| Lámina 8: probabilidad | Rango | Escala del equipo (P) |
|---|---|---|
| Muy bajo | < 10 % | 1 |
| Bajo | 10–25 % | 2 |
| Moderado | 25–50 % | 3 |
| Alto | 50–75 % | 4 |
| Muy alto | > 75 % | 5 |

| Lámina 8: efecto | Escala del equipo (I) |
|---|---|
| Insignificante | 1 |
| Tolerable | 2 |
| Serio | 3 o 4 (4 si afecta datos, seguridad o la entrega) |
| Catastrófico | 5 |

| Nivel (Laboratorio 9) | Puntaje P × I | Qué exige la HU que lo toca |
|---|---|---|
| Crítico | 20–25 | Estrategia, plan de contingencia, responsable y fecha; sin decisión del PO no se acepta ni se transfiere (RIE-08, RIE-09, RIE-10) |
| Alto | 12–19 | Estrategia y responsable; contingencia recomendada (RIE-08, RIE-10) |
| Medio | 6–11 | Se registra y se vigila; estrategia opcional |
| Bajo | 1–5 | Se registra; se acepta |

Correspondencia de estrategias: **prevención** de la lámina 11 ≈ *evitar* del Laboratorio 9; **minimización** ≈ *mitigar*; **contingencia** = qué hacer si ocurre. *Transferir* y *aceptar* del Laboratorio 9 son admisibles solo con decisión del PO (RIE-10).

## 7. Cómo entran en el informe

El informe sigue **la plantilla de la sección 3 de la guía principal** (encabezado, veredicto, fortaleza y mejora, estado, «Lo que hice ahora», apartados, resumen, «Qué se puede hacer hoy» y cierre). Los apartados nuevos se añaden **después del 4 📕 Arquitectura** y antes de «Resumen del estado»:

````markdown
## 5. 🧪 Pruebas   (fuente: lista PRU, guía complementaria sección 4)
### 👤 <Autor>      (misma tabla de 6 columnas)
### 🔍 Tú           (tabla: # | Punto | Estado | Qué falta | Dónde)

## 6. ⚙️ Integración continua   (fuente: lista CI, guía complementaria sección 5)
### 👤 <Autor>      (misma tabla de 6 columnas)
### 🔍 Tú           (tabla: # | Punto | Estado | Qué falta | Dónde)

## 7. 🛡️ Gestión de riesgos   (fuente: lista RIE, guía complementaria sección 6)
### 👤 <Autor>      (misma tabla de 6 columnas)
### 🔍 Tú           (tabla: # | Punto | Estado | Qué falta | Dónde)
Equipo: <riesgos que necesitan decisión del PO o recursos del equipo: cuál se acepta, cuál se transfiere y quién decide>.
````

Y la tabla «Resumen del estado» gana tres filas (se cuentan igual que las anteriores):

| PDF | ✅ Cumple | ⚠️ En parte | ❌ No cumple | ⏳ Pendiente de otro paso |
|---|---|---|---|---|
| Pruebas de software | n | n | n | n |
| Integración continua | n | n | n | n |
| Gestión de riesgos | n | n | n | n |

### 7.1 Reglas de relleno adicionales

Valen las diez reglas de la guía principal (sección 3) y, además:

1. **Punto (diap.):** el ID y las láminas, por ejemplo «Valores límite (PRU-04; 29, 30)». Las láminas salen de las matrices de la sección 11.
2. **Una fila por punto de cada lista** (PRU-01 a PRU-25, CI-01 a CI-16, RIE-01 a RIE-16). Si un punto no aplica, va como ⚪ con la razón; no se omite.
3. **HU sin código** (documentación, proceso, configuración): PRU y la mayoría de CI van como ⚪ con la razón. Siguen aplicando **PRU-21** (si se citan pruebas), **CI-15** (CI verde sobre el último SHA), **CI-16** (si toca el workflow) y **RIE-16** (riesgo residual).
4. **Dónde** en PRU: archivo y línea de la prueba, o su nombre completo. En CI: URL del run de Actions y SHA. En RIE: identificador del riesgo (`R07`) o enlace a la fila del registro.
5. **Un dato que hoy no existe** (cobertura, E2E automatizado) no se marca ❌ por sí solo: va como ⏳ con la acción concreta, salvo que esté en la lista de bloqueantes de la sección 8.
6. **Una fila ✅ de PRU, CI o RIE sin evidencia nombrada baja a ⏳**, igual que en la guía principal (regla 4).
7. **Los hechos de la sección 10** son punto de partida del 21/12/2026: se reconfirman con el comando del día antes de citarlos como estado actual.
8. En el comentario del PR (guía principal, sección 9) las etiquetas son `[PRU-nn]`, `[CI-nn]` y `[RIE-nn]`.

Ejemplo **ilustrativo** (no es un hallazgo real), fila del autor:

| # | Punto (diap.) | Estado | Qué cumple y en qué | Qué falta | Dónde |
|---|---|---|---|---|---|
| PRU-04 | Valores límite (PRU-04; 29, 30) | ⚠️ | Casos de 3 y 4 caracteres en el título | Falta el caso de 2 caracteres y los de 0, 1, 480 y 481 minutos | `<archivo>:<línea>` |

## 8. Bloqueantes y no bloqueantes nuevos

Se suman a los de la sección 8 de la guía principal; el veredicto (Aprobable, Cambios solicitados, En espera) se decide igual.

**Bloqueante** (impide fusionar):

- Criterio con límite explícito (mínimo, máximo, plazo, cantidad de intentos) **sin caso en el límite** [PRU-04].
- Defecto corregido **sin prueba de regresión** [PRU-22].
- Pruebas **omitidas o silenciadas** (`skip`, `only`, `todo`, `continue-on-error`, `|| true`, `|| echo`) sin razón, fecha y dueño [CI-08].
- Evidencia de pruebas o de CI **simulada, ajena o no reproducible** [PRU-21, CI-12].
- Pruebas que pueden **enviar correo, escribir en una base real o usar servicios reales** [PRU-20].
- Un check obligatorio **rojo, cancelado, pendiente o ausente** sobre el último SHA del PR [CI-15].
- Cambio al workflow que **debilita controles o amplía permisos** sin razón [CI-09, CI-16].
- Riesgo Crítico o Alto que la HU toca **sin estrategia, responsable ni decisión del PO** [RIE-08, RIE-09, RIE-10].
- Riesgo de privacidad, seguridad o accesibilidad **sin criterio verificable** [RIE-13].

El criterio de aceptación sin ninguna prueba ni evidencia ya es bloqueante en la guía principal; **PRU-01** es su detalle.

**No bloqueante** (se anota y se programa; comentario con propuesta, no `CHANGES_REQUESTED`): cobertura no medida [PRU-11; el umbral es REQ-13, pendiente del PO]; tabla de decisión incompleta en una regla simple [PRU-05]; aceptación solo manual mientras se declare como tal [PRU-09]; nombres de prueba sin `HU-0nn CA-nn` [PRU-02]; assertions débiles aisladas [PRU-13]; dobles sin reinicio explícito cuando no hay contaminación demostrada [PRU-17]; acciones con aviso de versión de Node o sin artefactos [CI-07, CI-11]; YAML sin comentario del porqué [CI-10]; riesgos Medio o Bajo sin estrategia [RIE-08]; registro sin fecha de revisión [RIE-12]; lecciones sin registrar [RIE-15].

## 9. Qué debe cumplir cada HU

Punto de partida **fechado el 21/12/2026**, armado con lo que hay en `main`, las reglas ya documentadas de cada HU y los nombres de sus pruebas. No sustituye la tarjeta de Jira ni el diff: antes de usarlo en un informe se confirma contra ambos. La última columna es una **pregunta de arranque**, no un hallazgo.

| HU | Pruebas en `main` (nivel) | Técnicas de PRU que más pesan | Riesgos del Anexo A | Primera comprobación sugerida |
|---|---|---|---|---|
| **HU-001** · CGB-6 · Acceder al área interna | `autenticacion.test.mjs` (2 pruebas: TDD y BDD con integración) | PRU-04 vencimiento de sesión (`expiraEn <= ahora`; sesión de 8 h); PRU-03 credenciales válidas, inválidas y vacías; PRU-05 rol × ruta | R07, R08 | ¿Hay caso justo antes y justo después del vencimiento y uno por rol y ruta privada? |
| **HU-002** · CGB-1 · Crear una capacitación | `capacitacion.test.mjs` (HU-002: TDD y BDD) | PRU-04 título 2/3 caracteres, descripción 9/10, categoría 60/61, duración 0/1/480/481; PRU-03 unidad (CIIP, GEOMINA, BIOMEDIC, GENERAL) y ámbito (PUBLICO, INTERNO) | R07, R12 | ¿Cada umbral de `validaciones-capacitacion.ts` tiene su caso en el límite? |
| **HU-003** · CGB-11 · Construir contenido con slides | `capacitacion.test.mjs` (HU-003: cinco casos de dominio: crear, validar, reordenar, multimedia y eliminar con reindexado); en `main` no hay prueba de la ruta de slides | PRU-06 título y contenido mínimos; PRU-04 orden correlativo; PRU-08 y PRU-20 para la ruta | R05, R17, R18 | ¿La ruta `slides` tiene prueba de integración o evidencia manual? |
| **HU-004** · CGB-16 · Previsualizar y publicar | `publicacion.test.mjs`, `publicacion-integracion.test.mjs`, `vista-previa.test.mjs` (unidad, integración y vista) y evidencia real en Atlas (`docs/HU004-ACEPTACION-ATLAS.md`, `docs/evidencias-hu004/`) | PRU-04 cero o una diapositiva; PRU-05 estado × ámbito × sesión; PRU-22 | R07, R09 | Cubre unidad, integración y vista, y además tiene aceptación real manual en Atlas: ¿esa evidencia trae fecha y SHA (PRU-21)? |
| **HU-005** · CGB-21 · Explorar capacitaciones públicas | `catalogo-publico.test.mjs` (4 pruebas) | PRU-05 estado × ámbito; PRU-03 unidad y categoría | R07 | ¿Una capacitación interna o en borrador nunca sale en el catálogo anónimo (un caso por combinación)? |
| **HU-006** · CGB-26 · Consultar una capacitación pública | `visor-capacitacion.test.mjs` (1 prueba BDD con varios contratos) | PRU-05; PRU-06 identificador inexistente, de borrador o interno; PRU-12 | R07, R18 | ¿Un id inexistente o no público responde sin filtrar datos? |
| **HU-007** · CGB-31 · Crear área y puestos | `organizacion.test.mjs`, `organizacion-api.test.mjs`, `organizacion-ui.test.mjs` y `docs/evidencias-hu007/` | PRU-05 rol × origen × sesión (anónimo 401, colaborador 403, origen ajeno 403); PRU-06 unicidad e integridad sin escribir; PRU-17 y PRU-18 (sección 10, H9) | R07, R09 | ¿La prueba de seguridad de la API es repetible y no depende del orden? |
| **HU-008** · CGB-36 · Crear y secuenciar ruta | `rutas-onboarding.test.mjs` (9 pruebas) y `docs/evidencias-hu008/` | PRU-05 capacitación publicada × repetida × orden correlativo; PRU-06 título y objetivo inválidos, área o puesto inexistente | R07, R12 | ¿«Reordenar una ruta activa» tiene decisión del PO registrada y su caso? (conflicto de `REQUISITOS_APLICADOS.md`) |
| **HU-009** · CGB-41 · Registrar colaboradores y asignar rutas | Sin código en `main`; PR #18 abierto con cambios solicitados | PRU-03 y PRU-06 correo duplicado y formato; PRU-05 rol; PRU-20 si envía correo | R07, R08, R15 | ¿El PR está al día con `main` y trae pruebas de los tres niveles? |
| **HU-010** · CGB-46 · Activar cuenta mediante token | Sin código en `main`; PR #11 abierto con cambios solicitados | PRU-04 vigencia del token (48 h frente a 7 días) y contraseña (8 frente a 12): decisiones del PO; PRU-06 token usado, vencido o alterado; PRU-20 correo | R08, R15 | ¿La vigencia y la longitud de contraseña tienen decisión del PO y caso en el límite? |
| **HU-011** · CGB-51 · Panel Mi Onboarding | Sin código en `main`; PR #26 abierto con cambios solicitados; su CI falló una vez el 18/11/2026 (H9) | PRU-05 colaborador × ruta asignada; PRU-09 recorrido; PRU-18 | R01, R15, R16 | ¿Una persona colaboradora nunca ve rutas ni progreso de otra? |
| **HU-012** · CGB-56 · Completar capacitación y registrar avance | `progreso-capacitacion.test.mjs` (17 pruebas `CA-01`…), `visor-progreso.test.mjs` (7 de interfaz) y `docs/evidencias-hu012/` | PRU-04 primer y último slide; PRU-05 confirmados × último; PRU-06 no saltar slides | R15, R16 | ¿Hay caso de finalizar sin confirmar el último slide y está probado el aviso de que la posición se guarda? |
| **HU-013** · CGB-61 · Configurar microtest | `configuracion-microtest.test.mjs` (5), `…-api.test.mjs` (5), `…-ui.test.mjs` (2) y `docs/evidencias-hu013/` | PRU-04 preguntas 1 y 50, opciones 2 y 6, nota mínima 1–100 %, intentos 1–10; PRU-03 | R07, R12 | ¿Hay casos en 0/1, 50/51, 1/2, 6/7, 0/1, 100/101 y 10/11? |
| **HU-014** · CGB-66 · Realizar microtest | Sin código en `main`; PR #13 abierto con cambios solicitados | PRU-04 último intento permitido y el siguiente; PRU-05 intento × nota mínima; PRU-20 reloj | R15, R16 | ¿Se prueba el último intento y el que lo excede? |
| **HU-015** · CGB-71 · Consultar avance de colaboradores | Sin código; planificada para el Sprint 3 | PRU-05 rol × área; PRU-09 | R15, R16 | Antes de codificar: ¿quién ve el progreso de quién está escrito como criterio verificable (RIE-13)? |

**Historias nuevas propuestas (HU-016 a HU-025).** Son propuestas **no aprobadas por el PO** y el documento que las define aún no está en `main`; si se aprueban, se les aplican las mismas listas. Pistas: las de sesiones, inscripción y asistencia (016, 017, 019) necesitan PRU-04 (cupos y fechas) y PRU-05; recordatorios (021) y todo lo que envíe correo exige PRU-20; certificados (020) es un conflicto de alcance abierto con el informe del producto (REQ-11); estadísticas (022), aviso de privacidad (023), derechos y bajas (024) y protección contra abuso (025) nacen con criterio verificable de riesgo (RIE-13) y se vinculan a R07, R08, R15 y R16.

## 10. Estado de partida (21/12/2026)

Hechos comprobados ese día sobre `main` y la CI. Las listas los citan como «sección 10, H*n*». **Son una fotografía fechada**: se reconfirman con el comando indicado antes de citarlos como estado actual.

| # | Hecho | Fuente o comando | Lo usan |
|---|---|---|---|
| H1 | 16 archivos en `tests/`; `npm test` = `tsx --test tests/*.test.mjs`. Sin `skip`, `only` ni `todo` en `tests/` ni en `.github/` | `git ls-files tests`, `git grep` sobre `main` | PRU-15, CI-08 |
| H2 | Ejecución de referencia (PR del informe final: cambios solo de documentación sobre `main`), run `50966416612` del 22/12/2026 a las 03:49 UTC: **134 pruebas, 134 pasan**, 0 fallan, 0 canceladas, 0 omitidas, 0 `todo`, 6,2 s | `gh run view 50966416612 --log` | PRU-16, CI-04 |
| H3 | Niveles presentes: unidad (dominio), integración de ruta con Prisma sustituido en memoria (`prisma.<modelo>.<método> = async …`) e interfaz con happy-dom y Testing Library. **No hay pruebas contra una base real**; la aceptación real es manual contra Atlas (`docs/HU004-ACEPTACION-ATLAS.md`, `docs/evidencias-hu0nn/`) | `git grep` en `tests/`; `docs/` | PRU-08, PRU-09, PRU-10 |
| H4 | **Sin cobertura ni E2E automatizado**: los scripts de `package.json` son `dev`, `build`, `start`, `lint`, `test`, `seed` y `postinstall`, sin script de cobertura, y entre las dependencias de desarrollo no hay Playwright, Cypress, Vitest, Jest, c8 ni nyc; el workflow no usa `upload-artifact` | `package.json`, `git grep` | PRU-09, PRU-11, CI-11 |
| H5 | Workflow `ci.yml`: disparadores `pull_request` y `push` a `main`; `permissions: contents: read`; `concurrency` con `cancel-in-progress`; tres jobs (`verificar` «Lint y pruebas», `compilar` «Build», `seguridad` «Seguridad (npm audit)»); Node 22 con `cache: npm`; `actions/checkout@v4` y `actions/setup-node@v4` | `.github/workflows/ci.yml` | CI-05 a CI-09 |
| H6 | El run `50966416612` muestra en los tres jobs el aviso de que Node 20 está en desuso para `actions/checkout@v4` y `actions/setup-node@v4` (se ejecutan a la fuerza con Node 24) | log del run | CI-07 |
| H7 | El job «Seguridad» es **informativo** (`npm audit --omit=dev --audit-level=high \|\| echo "::warning …"`); su comentario dice que se quitará el `\|\|` al actualizar `next` y `zod`, y esa actualización ya se hizo en CGB-79 (`487b135`) sin que se quitara. Resultado del día **en producción**: 1 vulnerabilidad **moderada** (`semver` dentro de `sharp`) y 0 altas o críticas. `npm ci` informa además 15 en el árbol completo (8 moderadas, 6 altas y 1 crítica); el check solo audita producción (`--omit=dev`), así que esas quedan fuera de su alcance | `ci.yml`, log del run, `git log` | CI-08, CI-15, RIE-14 |
| H8 | Duración en el run `50966416612` (marcas de tiempo del log): Lint y pruebas ≈ 87 s · Build ≈ 92 s · Seguridad ≈ 7 s | log del run | CI-04 |
| H9 | Historial real de fallos: run `44342124032` (PR de CGB-51, rama `feature/CGB-51-mi-onboarding`, 18/11/2026): 159 pruebas, 157 pasan, 2 fallan —«Seguridad: rechaza anónimo (401), colaborador (403) y origen ajeno (403) sin escribir» de HU-007 (`tests/organizacion-api.test.mjs:162`) y su prueba contenedora—; el push a `main` anterior (`44336039338`, 15:28 UTC) estaba en verde y la siguiente ejecución del mismo PR (`44354750966`, 17:05 UTC) pasó. **La causa no se determinó.** Además, tres ejecuciones de `main` del 18/11 quedaron `cancelled` por la regla de concurrencia y la siguiente (`44333982995`) pasó | `gh run list`, `gh run view --log` | PRU-17, PRU-18, CI-14, CI-15 |
| H10 | Los PR #11 (HU-010), #13 (HU-014), #18 (HU-009) y #26 (HU-011) siguen **abiertos**, con `reviewDecision` = `CHANGES_REQUESTED` y `mergeStateStatus` = `BLOCKED`; última actualización 18/11/2026 | `gh pr view <n>` | R01, R14 |
| H11 | 10 archivos de `src/app` importan `prisma` o `@prisma/client` directamente (coincide con R05) | `git grep -lE "prisma\|@prisma/client" -- src/app` | R05 |
| H12 | En `src/` de `main` no aparece ningún aviso de privacidad ni de consentimiento ni la Ley 29733; lo más cercano es el aviso de HU-012 «Tu posición se guarda para que puedas reanudar» (probado en `tests/visor-progreso.test.mjs`) y la prueba CA-04 de aislamiento entre cuentas | `git grep -i` en `src/`, `docs/HU012-VALIDACION.md` | RIE-13, R15 |
| H13 | Las diapositivas 5 a 8 (Diseño, Arquitectura, Pruebas, CI, Riesgos) y el registro de riesgos del Laboratorio 9 (`Labos/Guia9/`) **no están versionados en `main`**; el Anexo A incrusta el registro | `git ls-files Diapos Labos/Guia9` | RIE-01 a RIE-16 |

Mejoras que **esta guía propone y no ejecuta** (cada una es una tarea con su clave de Jira y su PR de mantenimiento): quitar el `\|\| echo` del job «Seguridad» ahora que no hay altas ni críticas en producción (H7) y decidir qué hacer con las 6 altas y la crítica de desarrollo; actualizar las acciones por el aviso de Node 20 (H6); medir cobertura en la CI y subir el reporte como artefacto (H4); versionar el registro de riesgos (H13); añadir un campo «Riesgos» a la plantilla de PR.

## 11. Matriz de exigencias: qué pide cada documento y qué debe llevar toda HU

Esta sección es el análisis lámina por lámina de los tres documentos (PRU 80, CI 42, RIE 14). Cada fila une **lo que pide la lámina** con **lo que toda historia debe llevar** y **dónde se comprueba**. La columna *ID* remite a las listas de las secciones 4 a 6; la columna *Diap.* es la que se cita en el informe (sección 7). Las láminas de portada, de sección, de referencias y de cierre figuran como *contexto*: no exigen nada a la HU. La numeración es la de la página del PDF.

### 11.1 PRU — Pruebas de software (80 láminas)

| Diap. | Qué pide la lámina | Qué debe llevar toda HU | Se comprueba en | ID |
|---|---|---|---|---|
| 1–3 | Portada, título y autoría | Contexto, sin exigencia para la HU | — | contexto |
| 4 | Propósito: diferenciar verificación, validación y niveles; diseñar equivalencia, límites y tablas de decisión; ciclo Red–Green–Refactor y deuda; justificar qué demuestra y qué no demuestra una prueba | El informe dice qué demuestran las pruebas de la HU y qué no | Informe | PRU-25 |
| 5–6 | Reto del factorial: ¿qué pasa con −1? ¿y con un valor cuyo factorial desborda `long`? Cuatro entradas concretas no son todo el dominio | Casos de entrada inválida y de exceso, no solo el caso feliz | `tests/` | PRU-06 |
| 7 | Dijkstra: las pruebas muestran la presencia de errores, no su ausencia | Ningún «sin errores» en el PR ni en el informe | Informe, PR | PRU-25 |
| 8 | Caso HBO Max (junio 2021): usuarios recibieron un correo «Integration Test Email #1»; preguntas: cómo aislar destinatarios y servicios de prueba, qué controles impiden un envío no previsto, qué señales permiten detectarlo (la lámina aclara que la causa interna no puede inferirse solo del correo) | Pruebas sin correo, red ni datos reales; destinatarios y servicios de prueba aislados | `tests/`, `.env.example` | PRU-20 |
| 9 | Stack Overflow 2019: 41,8 % usaba pruebas unitarias en el proceso de la empresa y 20,5 % las hacía por iniciativa propia; cifras históricas, no una medida actual | Contexto: no se usa como criterio de calidad | — | contexto |
| 10 | JetBrains 2023: conviven unitarias (63 %), integración (47 %), E2E (34 %) y rendimiento (32 %); respuestas múltiples, no se suman | Más de un nivel de prueba por HU cuando el criterio lo exige | `tests/` | PRU-10 |
| 11 | SQLite 3.42.0: 92 M de líneas de pruebas y cuatro familias; incluso una cobertura elevada no demuestra ausencia total de defectos | Esfuerzo de pruebas proporcional al riesgo; la cobertura no se presenta como garantía | Informe | PRU-25 |
| 12 | Sección 1: conceptos y niveles | Contexto | — | contexto |
| 13 | Qué es una prueba: entrada, precondición, acción y resultado esperado; una ejecución aporta resultado observado, evidencia e interpretación | Cada caso con los cuatro elementos; resultado observado y evidencia guardados | `docs/HU0nn-VALIDACION.md` | PRU-01 |
| 14 | Error, defecto y falla: `<=` en lugar de `<` admite al estudiante 31 de 30; un defecto queda oculto si las pruebas no alcanzan su condición | Todo umbral se prueba donde puede fallar la comparación | `tests/` | PRU-04 |
| 15 | Verificación («¿cumple lo especificado?») frente a validación («¿resuelve la necesidad del usuario?»); un requisito incompleto bien implementado no resuelve el problema | Las pruebas verifican; el PO o la persona usuaria valida | PR, `docs/HU0nn-VALIDACION.md` | PRU-09 |
| 16 | Niveles de prueba: la pirámide orienta costo y cantidad relativa, no fija proporciones; la aceptación evalúa criterios de negocio y puede abarcar varios niveles | Cada criterio en el nivel más barato que lo demuestra | `tests/` | PRU-07, PRU-08, PRU-09, PRU-10 |
| 17–18 | Nivel unidad: regla `ControlVacantes` y su prueba JUnit | Regla de dominio aislada, rápida y sin infraestructura | `tests/<dominio>.test.mjs` | PRU-07 |
| 19–20 | Nivel integración: `ServicioMatricula` con un repositorio en memoria real, sin mock | La colaboración se prueba con el colaborador real cuando se puede | `tests/*-api.test.mjs` | PRU-08 |
| 21–22 | Sistema/E2E y aceptación no son lo mismo; E2E no reemplaza las unitarias; recorrido visible con una captura ilustrativa | Recorrido completo por criterio con evidencia propia (la captura de la lámina es ilustrativa) | `docs/evidencias-hu0nn/` | PRU-09, PRU-21 |
| 23–24 | Actividad y solución: clasificar pruebas por nivel | Cada prueba de la HU tiene un nivel declarado | `docs/HU0nn-VALIDACION.md` | PRU-09, PRU-10 |
| 25 | Sección 2: diseño de casos | Contexto | — | contexto |
| 26 | Del requisito al caso: el oráculo sale del requisito | El valor esperado viene del criterio, no del código | `tests/` | PRU-01, PRU-13 |
| 27–28 | Particiones de equivalencia (un representante por clase) y `@ParameterizedTest` | Clases válidas e inválidas con representante; casos repetitivos como tabla de casos | `tests/` | PRU-03, PRU-06, PRU-15 |
| 29–30 | Valores límite: justo antes, en el límite y después (29, 30, 31); también −1, 0 y 1 | Casos debajo, en y encima de cada umbral | `tests/` | PRU-04, PRU-06 |
| 31–32 | Tablas de decisión: una regla por combinación de condiciones | Tabla y un caso por regla cuando hay combinaciones | `docs/HU0nn-VALIDACION.md` | PRU-05 |
| 33 | Caja blanca: cobertura de sentencias y de ramas; una cobertura elevada no demuestra ausencia de defectos ni que se hayan especificado todos los requisitos | Cobertura sin sobredeclarar; ramas ejercitadas | Cobertura local | PRU-11, PRU-25 |
| 34 | Sentencias frente a ramas: 100 % de sentencias puede coexistir con ramas sin cubrir | Las dos alternativas de cada decisión de la regla nueva tienen caso | Cobertura local | PRU-11 |
| 35 | Trazabilidad requisito → criterio → caso (RF-01, P-01…); la matriz muestra qué criterio aún carece de pruebas | Matriz criterio ↔ prueba sin huecos | `docs/HU0nn-DISENO-Y-TRAZABILIDAD.md` | PRU-01, PRU-02 |
| 36–37 | Ejercicio y solución de las 25 vacantes: límites del enunciado | Límites del enunciado probados | `tests/` | PRU-04 |
| 38 | Sección 3: JUnit y buenas prácticas | Contexto | — | contexto |
| 39 | JUnit en un proyecto: una orden ejecuta toda la suite (`mvn test`) | `npm test` ejecuta toda la suite | `package.json` | PRU-15 |
| 40 | Estructura AAA: preparar, actuar, verificar | Cada prueba con las tres partes visibles | `tests/` | PRU-12 |
| 41 | Lámina en blanco en el PDF (solo lleva el número) | Contexto, sin contenido | — | contexto |
| 42–45 | Given–When–Then y Gherkin; la prueba JUnit usa la estructura pero no ejecuta el escenario sin una herramienta como Cucumber | Dado/Cuando/Entonces como redacción; no se declara «BDD automatizado» sin herramienta | `tests/` | PRU-12 |
| 46 | Cuándo una prueba pasa o falla; capturas históricas de JUnit 4 | Se examina la diferencia entre esperado y real; las capturas de la lámina no son evidencia propia | PR | PRU-21 |
| 47 | Assertions: el resultado esperado se deriva del requisito, no se copia del resultado observado | Afirmaciones del criterio (valor, estado, código, excepción) | `assert.*` en `tests/` | PRU-13 |
| 48 | Fixtures con `@BeforeEach` | Datos de prueba propios, por prueba o en `beforeEach` | `tests/` | PRU-14 |
| 49 | Suites y pruebas parametrizadas | Suite completa con `npm test`; casos como tabla | `tests/` | PRU-15 |
| 50 | FIRST: rápidas, independientes, repetibles, verificables y oportunas | Las cinco características comprobadas | `npm test` | PRU-16 |
| 51–54 | Ejemplo del carrito: pruebas no independientes por estado compartido, y su solución | Sin estado compartido entre pruebas; el archivo pasa solo y en conjunto | `tests/` | PRU-17 |
| 55 | Pruebas *flaky*: pasan o fallan sin cambios en el producto (temporización, concurrencia, estado compartido, dependencias externas); mejor sincronizar con un evento observable que con demoras arbitrarias | Ninguna prueba depende de esperas arbitrarias ni de servicios externos | Historial de Actions | PRU-18 |
| 56 | Testabilidad: separar reglas de la infraestructura; el cálculo se verifica sin servidor, HTTP ni base de datos | Reglas fuera de rutas e interfaz, probables sin servicios | `src/lib/`, `tests/` | PRU-19 |
| 57 | Stub: respuestas predefinidas para entradas indirectas | Stub declarado cuando se usa | `tests/` | PRU-20 |
| 58 | Mock: verifica la colaboración; no sustituye las pruebas de integración con componentes reales | Mock declarado; la integración real se prueba o se declara pendiente | `tests/` | PRU-08, PRU-20 |
| 59 | Regresión: volver a ejecutar casos aprobados tras un cambio; la suite es una red de seguridad parcial: protege solo lo especificado y verificado | Suite completa en cada cambio; lo no especificado no está protegido y se dice | `npm test`, CI | PRU-22, PRU-25 |
| 60 | Sección 4: TDD | Contexto | — | contexto |
| 61 | Figura del ciclo Red → Green → Refactor | Ciclo visible en la HU | `git log` | PRU-23 |
| 62–67 | Ciclo paso a paso: primer RED y GREEN, segundo RED y GREEN, REFACTOR | Prueba que falla, mínimo código para pasar, refactor con pruebas verdes | `git log --oneline`, Jira | PRU-23 |
| 68 | TDD: beneficios y límites; una prueba mal planteada puede codificar una regla incorrecta; no sustituye la aceptación ni la integración | Se declaran los límites del TDD; la aceptación sigue siendo necesaria | PR | PRU-23 |
| 69 | Sección 5: refactor y deuda técnica | Contexto | — | contexto |
| 70 | *Code smells*: método largo, regla duplicada, número mágico, dependencia rígida | Indicios identificados en el diff | PR | PRU-24 |
| 71 | Refactor antes y después: ejecutar pruebas de regresión antes y después | Refactor sin cambio de conducta, con las mismas pruebas | `git log` | PRU-24 |
| 72 | Deuda técnica: el costo futuro del atajo de hoy; no toda solución sencilla es deuda | Deuda aceptada registrada con dueño y fecha | Jira, PR | PRU-24 |
| 73 | Taller integrador de 50 minutos: particiones y límites, tabla de decisión, pruebas, detectar-corregir-refactorizar y regresión; producto: casos justificados, pruebas y explicación de los resultados | La HU entrega casos justificados, pruebas y explicación | `docs/HU0nn-VALIDACION.md` | PRU-01 |
| 74 | Taller: encontrar el defecto (`registrados <= capacidad`); ¿qué caso lo detecta? | El caso en el límite revela el defecto | `tests/` | PRU-04, PRU-22 |
| 75 | Taller: la prueba de grupo completo debe fallar con el código inicial y la otra debe pasar | Prueba que falla antes del arreglo | `git log` | PRU-22 |
| 76 | Taller: corrección `<` y verificación final con límites, entradas inválidas y prerrequisitos; el registro real debe gestionar concurrencia y persistencia | Prueba de regresión permanente; se declara lo que la prueba de unidad no cubre | `tests/`, informe | PRU-22, PRU-25 |
| 77 | Conclusiones: una prueba valiosa no es la que solo pasa, es la que aporta evidencia relevante | El informe resume qué se demostró y qué no | Informe | PRU-25 |
| 78–79 | Bibliografía y referencias | Contexto | — | contexto |
| 80 | Cierre | Contexto | — | contexto |

### 11.2 CI — Integración continua (42 láminas)

| Diap. | Qué pide la lámina | Qué debe llevar toda HU | Se comprueba en | ID |
|---|---|---|---|---|
| 1–3 | Portada, título y autoría | Contexto, sin exigencia para la HU | — | contexto |
| 4 | Propósito de la sesión | Contexto | — | contexto |
| 5 | «En mi computadora funciona»: el resultado no puede depender de una máquina | Build y pruebas reproducibles desde cero con el lockfile | Job «Build» | CI-02 |
| 6 | Un cambio mínimo (`<` por `<=`) compila pero incumple la regla | Compilar no basta: las pruebas detectan el incumplimiento | Job «Lint y pruebas» | CI-03, CI-14 |
| 7 | Sección: qué es CI | Contexto | — | contexto |
| 8 | Qué es CI: cambios pequeños y frecuentes, build y pruebas automáticas, feedback rápido | Ramas y PR pequeños, integrados seguido | PR | CI-01 |
| 9 | Figura: integración tardía frente a integración frecuente | Integrar seguido en lugar de al final | `git log` | CI-01 |
| 10 | Cuatro principios: integrar con frecuencia, build automatizado, pruebas automáticas, feedback rápido; CI detecta pronto, no promete software libre de errores | Los cuatro principios cubiertos por el workflow; el verde no se vende como garantía | `ci.yml`, PR → Checks | CI-01, CI-02, CI-03, CI-04, CI-13, CI-15 |
| 11 | ¿Se necesita un servidor? CI autogestionada frente a CI como servicio | Sin servidor propio: GitHub Actions como servicio | `ci.yml` | CI-07 |
| 12 | Herramientas: Jenkins, GitHub Actions, GitLab CI | La herramienta del proyecto es Actions | `ci.yml` | CI-07 |
| 13 | Figura: controlador y agentes frente a servicio de workflows y runner | El runner lo aporta GitHub | `ci.yml` | CI-07 |
| 14 | Runner: GitHub-hosted o self-hosted; no confundir runner con step | Runner alojado (`ubuntu-latest`); steps bien nombrados | `ci.yml` | CI-06, CI-07 |
| 15 | Sección: Git y GitHub | Contexto | — | contexto |
| 16 | Cuatro conceptos: commit, branch, push, pull request | Recorrido normal de GitHub Flow de la guía principal | PR | CI-05 |
| 17 | Figura: cambio → Git/GitHub → workflow → runner → feedback | Todo cambio dispara el workflow sin pasos manuales | PR → Checks | CI-05 |
| 18 | Disparadores `on:` | `pull_request` y `push` a `main` cubiertos | `ci.yml` | CI-05 |
| 19–20 | Ejercicio de disparadores | La HU sabe qué evento dispara su verificación | `ci.yml` | CI-05 |
| 21 | Sección: anatomía de un workflow | Contexto | — | contexto |
| 22 | Vocabulario: workflow, trigger, job, step, runner y artefacto | Términos bien usados en el YAML y en el PR | `ci.yml` | CI-06, CI-11 |
| 23 | Figura: workflow → job «verificar» → steps | Estructura legible | `ci.yml` | CI-06 |
| 24 | Steps, jobs y stages; `needs`; no copiar `stages` de GitLab | `needs` si hay dependencia; sin sintaxis de otra herramienta | `ci.yml` | CI-06 |
| 25 | Build con Maven (compilar, probar, empaquetar; `mvn clean verify`) | `npm ci`, lint, pruebas y build como tareas separadas | `ci.yml`, `package.json` | CI-02 |
| 26–27 | Ejemplo de una regla y su prueba JUnit | La regla de la HU tiene prueba que corre en CI | `tests/` | CI-03 |
| 28 | Figura: compilar no es lo mismo que superar las pruebas | Build verde no sustituye al job de pruebas | PR → Checks | CI-02, CI-03 |
| 29 | Logs y artefactos: reportes de pruebas; un `.jar` no es un job | Logs legibles; reporte como artefacto si se necesita | Pestaña Actions | CI-04, CI-11 |
| 30 | Sección: el workflow completo | Contexto | — | contexto |
| 31 | Estructura del proyecto: `pom.xml`, `src` y `.github/workflows/ci-java.yml` | El workflow vive en el repositorio y se versiona con el código | `.github/workflows/` | CI-16 |
| 32 | Workflow, parte 1: `on`, `permissions`, `runs-on`, checkout | Permisos mínimos y runner fijo; cambios al YAML revisados | `ci.yml` | CI-07, CI-09, CI-16 |
| 33 | Workflow, parte 2: `setup-java` con caché y `mvn -B clean verify`; `permissions: contents: read` | Versión fija del entorno, caché y orden único de ejecución | `ci.yml` | CI-07, CI-09, CI-16 |
| 34 | `uses` frente a `run` | Cada step con su propósito y nombre | `ci.yml` | CI-06, CI-10, CI-16 |
| 35 | Ejecución exitosa (captura rotulada como simulada); *Success* no garantiza ausencia de defectos | Evidencia con ejecución real; el verde no se toma como garantía | PR → Checks | CI-12, CI-13 |
| 36 | Qué pasa cuando una prueba falla: compila, la prueba falla, el pipeline informa y permite consultar logs; se corrige y se vuelve a ejecutar | Se lee el log, se corrige la causa y se espera la nueva ejecución; el PR no se integra en rojo | `gh run list`, PR | CI-04, CI-12, CI-14, CI-15 |
| 37 | Buenas prácticas: integrar cambios pequeños, pruebas rápidas y estables, fijar entorno, leer logs, YAML sencillo; evitar ramas de semanas, ignorar pruebas *flaky*, configuraciones locales ocultas y `-DskipTests` | Ninguna prueba omitida ni silenciada; entorno fijo; YAML simple | `ci.yml`, `tests/` | CI-01, CI-07, CI-08, CI-09, CI-10 |
| 38 | Sección: cierre | Contexto | — | contexto |
| 39 | Cinco ideas: CI es práctica de integración frecuente, no sinónimo de YAML; la señal más valiosa es la retroalimentación confiable y oportuna, no el color verde | Un verde confiable sobre el último SHA, no un verde cualquiera | PR → Checks | CI-04, CI-13, CI-15 |
| 40 | Actividad final: repositorio, YAML, código, pruebas, ejecución exitosa y otra fallida provocada, corrección y explicación de logs | Evidencias reales (URL de runs) en el PR; ejecución fallida provocada cuando se toca la CI | PR | CI-12 |
| 41 | Referencias | Contexto | — | contexto |
| 42 | Cierre | Contexto | — | contexto |

### 11.3 RIE — Gestión de riesgos (14 láminas)

| Diap. | Qué pide la lámina | Qué debe llevar toda HU | Se comprueba en | ID |
|---|---|---|---|---|
| 1 | Portada (citas de Gilb y Drucker) | Contexto, sin exigencia para la HU | — | contexto |
| 2 | Riesgo = problema potencial: incertidumbre y pérdida; identificar, probabilidad, impacto y plan de contingencia | Cada riesgo como condición → consecuencia | Registro, PR | RIE-01 |
| 3 | Categorías: del proyecto, del producto (técnicos) y de negocio | Cada riesgo clasificado; los éticos y legales son de negocio o de producto | Registro | RIE-03, RIE-13 |
| 4 | Charette: riesgos conocidos, predecibles e impredecibles | Lo conocido y lo predecible no se trata como sorpresa | Registro | RIE-04 |
| 5 | Proceso (Sommerville): identificación → lista de riesgos potenciales; análisis → lista priorizada; planificación → planes de prevención y contingencia; supervisión → valoración; se repite | Los cuatro pasos visibles en la HU y el riesgo residual al cierre | PR, registro | RIE-02, RIE-07, RIE-12, RIE-16 |
| 6 | Identificación con lista de verificación: tecnológicos, personales, organizacionales, de herramientas, de requisitos y de estimación | La HU recorre las seis categorías; los éticos y legales entran como criterios | PR, Jira | RIE-02, RIE-13 |
| 7 | Tabla ejemplo de identificación (14 riesgos numerados) | Riesgos con identificador (`R07`) y redacción comprobable | Registro | RIE-02 |
| 8 | Análisis: probabilidad (muy bajo < 10 %, bajo 10–25, moderado 25–50, alto 50–75, muy alto > 75) y efecto (catastrófico, serio, tolerable, insignificante) | Probabilidad y efecto con la escala de la sección 6.1 | Registro | RIE-05, RIE-06 |
| 9 | Tabla ejemplo de análisis | Probabilidad, efecto y nivel por riesgo, ordenados | Registro | RIE-05, RIE-06, RIE-07 |
| 10 | Regla 80-20: la minoría de riesgos concentra la mayor parte del daño | Se atienden primero los riesgos Crítico y Alto | Registro ordenado | RIE-07 |
| 11 | Planificación: prevención, minimización y contingencia | Estrategia por riesgo Crítico o Alto, contingencia y medida verificable | PR, `tests/`, Jira | RIE-08, RIE-09, RIE-11 |
| 12 | Tabla ejemplo de planificación (estrategia y responsable por riesgo) | Estrategia, plan de contingencia, responsable y medida verificable por riesgo | Registro | RIE-08, RIE-09, RIE-10, RIE-11 |
| 13 | Supervisión continua: un riesgo se vuelve más o menos probable, los efectos cambian; se revisa en cada revisión de avance | Registro reabierto en cada sprint o PR relevante; responsable y fecha; riesgo residual al cierre | Registro, PR | RIE-10, RIE-12, RIE-14, RIE-16 |
| 14 | Tres objetivos de la supervisión: valorar si los riesgos ocurren, si se aplican los pasos de prevención y recopilar información para análisis futuros | Riesgos ocurridos anotados con el paso aplicado; lecciones recopiladas | Registro, retrospectiva | RIE-14, RIE-15 |

### 11.4 Cómo se usa esta matriz

1. Al **abrir una HU**, el autor revisa la sección 2: son los artefactos nuevos que debe llevar.
2. Al **escribir el informe**, la columna *Diap.* sale de aquí y se copia al «Punto (diap.)» del apartado 5, 6 o 7.
3. Si un documento de clase cambia, se actualiza **primero** esta matriz y luego las listas 4 a 6.
4. Un punto que ninguna HU ha podido cumplir se eleva al equipo: o se corrige el proceso o se retira la exigencia, con la razón en Jira.

## 12. Mantenimiento de esta guía

- Cambia solo mediante PR revisado, como cualquier documento del repositorio, y se mantiene **sincronizada** con la guía principal (secciones 1, 2, 3, 8, 9 y 11.0) y con `skills/cgb-academy-review/SKILL.md`.
- Si se versionan las diapositivas o cambia alguna, se actualizan primero las matrices y la columna *Lámina*.
- Los hechos de la sección 10 son una fotografía fechada: cada vez que se usen en una revisión se reconfirman y, si cambian, se corrige la sección con la nueva fecha.
- Si un punto genera discusión repetida, se convierte en regla del PR (plantilla) o en una comprobación automática (CI) y se retira de la revisión manual.

### 12.1 Cambios incorporados el 21/12/2026

- **Nuevas listas:** PRU-01 a PRU-25 (`7_Pruebas_de_Software.pdf`), CI-01 a CI-16 (`8_Integracion_Continua.pdf`) y RIE-01 a RIE-16 (`8. Gestión de riesgos.pdf`), con matrices por lámina (80, 42 y 14 láminas).
- **Escala de riesgos alineada** con el Laboratorio 9 (sección 6.1) y registro de referencia R01–R18 incrustado (Anexo A).
- **Guía principal ampliada:** encabezado con siete fuentes, informe con los apartados 5, 6 y 7, bloqueantes nuevos, etiquetas de comentario y filas nuevas en el paquete mínimo (sección 11.0).
- **Skill nueva** `skills/cgb-academy-review/SKILL.md` para que cualquier asistente revise con las siete listas.

Pendiente de decisión del equipo y del PO: el umbral de cobertura (REQ-13), la escala de efecto de la sección 6.1 y qué hacer con el registro de riesgos (versionarlo en `docs/`). Hasta entonces se aplican como criterios de la guía.

## Anexo A. Registro de riesgos de referencia (Laboratorio 9)

Es el registro que el equipo construyó en el Laboratorio 9, **copiado aquí porque ese material no está versionado en `main`** (sección 10, H13). Escalas: probabilidad (P) e impacto (I) de 1 a 5; puntaje = P × I; niveles: Bajo 1–5, Medio 6–11, Alto 12–19, Crítico 20–25. Hay 1 riesgo crítico, 12 altos y 5 medios; ninguno bajo. La columna *Estado observado* contiene **solo hechos comprobados el 21/12/2026**; un guion significa que no se verificó, no que el riesgo haya desaparecido.

| ID | Categoría | Riesgo | P | I | Puntaje · Nivel | Mitigación registrada | Responsable | Estado observado el 21/12/2026 |
|---|---|---|---|---|---|---|---|---|
| R01 | Tiempo | El Sprint 2 no se completa: al día 8 había 32 SP pendientes y la capacidad estimada era ≈ 25 SP | 5 | 4 | 20 · Crítico | Priorizar CGB-51 y CGB-56, mover al Sprint 3 lo que no entre, actualizar Jira a diario | Scrum Master | Cuatro historias del Sprint 2 (HU-009, HU-010, HU-011 y HU-014) siguen sin integrar en `main`, con PR abierto y cambios solicitados (H10) |
| R02 | Equipo | Cuello de botella en revisión: WIP de 2 y quien publica un PR no puede aprobarlo | 4 | 3 | 12 · Alto | Swarming sobre PR pendientes, revisores rotativos, PR pequeños por historia | Product Owner | — |
| R03 | Equipo | Dependencia de pocas personas con conocimiento exclusivo de un módulo | 3 | 4 | 12 · Alto | Revisión cruzada, documentación en `docs/`, historias distribuidas entre integrantes | Scrum Master | — |
| R04 | Tecnología | Next.js 16 con cambios incompatibles respecto a lo conocido (APIs y convenciones) | 3 | 3 | 9 · Medio | Leer `node_modules/next/dist/docs` antes de codificar, pruebas automáticas con `npm test` | Desarrolladores | — |
| R05 | Tecnología | Deuda técnica: 10 archivos de `src/app` importan Prisma directamente, contra la arquitectura en capas | 4 | 3 | 12 · Alto | Migrar a servicio y repositorio cuando una HU los toque; prohibir nuevos casos con `git grep` en revisión | Desarrolladores | Siguen siendo 10 los archivos de `src/app` que importan Prisma (H11) |
| R06 | Seguridad | Vulnerabilidades en dependencias de producción (ya ocurrió: next, zod y happy-dom, CGB-79) | 4 | 4 | 16 · Alto | Auditoría periódica con `npm audit`, actualizar dependencias por PR dedicado | Desarrolladores | Ocurrió y se atendió en CGB-79 (`487b135`); el 21/12/2026 la auditoría de producción informa 1 vulnerabilidad moderada y 0 altas o críticas; el árbol completo (con dependencias de desarrollo) tiene 15, entre ellas 6 altas y 1 crítica (H7) |
| R07 | Seguridad | Acceso indebido a contenido o datos de otra área u organización por permisos mal aplicados | 3 | 5 | 15 · Alto | Identidad y permisos desde la sesión (nunca del cuerpo), pruebas de autorización por rol | Desarrolladores | Hay pruebas de 401 y 403 en HU-007 (`tests/organizacion-api.test.mjs:162`); no se verificó que las demás rutas privadas las tengan |
| R08 | Seguridad | Robo o fuga de credenciales y del secreto de sesión (JWT con `jose`, contraseñas con `bcrypt`) | 2 | 5 | 10 · Medio | Secretos solo en variables de entorno, nunca en el repositorio; rotación y contraseñas con hash | Scrum Master | — |
| R09 | Infraestructura | Caída o límite del plan de MongoDB Atlas, o cambios de esquema sin migración (`db push`) | 3 | 5 | 15 · Alto | Copias de seguridad de Atlas, registrar cada `db push`, índices únicos y entorno de prueba separado | Product Owner | El `db push` de CGB-35 y sus índices únicos quedaron registrados (`72cecae`) |
| R10 | Infraestructura | Despliegue en VPS con Dokploy: caída del servidor o build que falla por depender de la red (caso fuentes, CGB-80) | 3 | 4 | 12 · Alto | Recursos propios en el repositorio, verificación del build en CI, plan de rollback | Scrum Master | Ocurrió y se atendió en CGB-80 (`6b77d33`, fuentes servidas desde el repositorio); el job «Build» pasa en la CI (H2, H8) |
| R11 | Usuarios | Baja adopción: el personal no completa la inducción por falta de hábito o de tiempo | 3 | 4 | 12 · Alto | Rutas de onboarding claras, recordatorios, métricas de progreso por área | Product Owner | — |
| R12 | Usuarios | Requisitos mal entendidos por falta de validación con los usuarios reales (no hubo entrevistas) | 3 | 4 | 12 · Alto | Validar criterios de aceptación con el PO y los stakeholders; no declarar pruebas que no ocurrieron | Product Owner | — |
| R13 | Usuarios | Usuarios con poca experiencia digital o conectividad limitada no logran usar la plataforma | 3 | 3 | 9 · Medio | Interfaz simple, diseño responsivo, lenguaje claro y guías de uso | Desarrolladores | — |
| R14 | Tiempo | Cierre del semestre: el alcance (HU-011 y otras) supera lo posible antes de la entrega final | 4 | 4 | 16 · Alto | *Story splitting*, definir MVP, congelar alcance con el PO | Product Owner | Ver R01 (H10) |
| R15 | Ético/Legal | Tratamiento de datos personales (nombre, correo, progreso) sin consentimiento claro, contra la Ley 29733 de Protección de Datos Personales del Perú | 3 | 5 | 15 · Alto | Política de privacidad, consentimiento explícito, recoger solo los datos necesarios, acceso por rol | Product Owner | En `src/` de `main` no hay aviso de privacidad ni de consentimiento; existe el aviso de HU-012 y la prueba CA-04 de aislamiento entre cuentas (H12). Las historias HU-023 y HU-024 son propuestas sin aprobar por el PO |
| R16 | Ético/Legal | Uso del progreso del trabajador para evaluarlo o sancionarlo sin que haya sido informado | 2 | 4 | 8 · Medio | Definir y comunicar el propósito de las métricas; mostrar datos individuales solo al propio usuario y a su jefe de área | Product Owner | — |
| R17 | Ético/Legal | Contenido de capacitación con material con derechos de autor o de terceros sin licencia | 3 | 3 | 9 · Medio | Registrar la fuente y licencia de cada contenido, revisión del contenido antes de publicar | Product Owner | — |
| R18 | Ético/Legal | Falta de accesibilidad: personas con discapacidad visual o auditiva quedan fuera de la inducción | 3 | 4 | 12 · Alto | Contraste y etiquetas accesibles (WCAG), subtítulos en videos, revisión en la lista de aceptación | Desarrolladores | — |

### A.1 Cómo la usa una HU

1. **Identificar** qué filas toca la HU (por tema: permisos → R07; datos personales → R15 y R16; dependencias → R06; despliegue → R10; contenido → R17 y R18).
2. **Declararlas en el PR** con esta tabla (se propone añadirla como campo de la plantilla de PR en una tarea de mantenimiento):

```markdown
### Riesgos de esta HU
| ID | Riesgo | P | I | Nivel | Qué hace esta HU | Riesgo residual y decisión |
|---|---|---|---|---|---|---|
| R07 | Acceso indebido a datos de otra área | 3 | 5 | Alto (15) | Pruebas de 401/403 por rol en `<archivo>:<línea>` | Residual: <…>. Decisión del PO: <ninguna, pendiente o registrada en CGB-n> |
```

3. **Proponer filas nuevas** (siguiente identificador libre, R19, R20…) cuando la HU introduce un riesgo que el registro no tiene, con categoría, P, I, mitigación y responsable.
4. **Actualizar** P, I o *Estado observado* cuando un hecho lo cambie, con fecha; la matriz se revisa en cada sprint, como pide el Laboratorio 9.
