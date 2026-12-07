# Goat — Arquitectura agéntica y guía operativa multi-worktree

Goat es una app de gimnasio personal, local-first y offline: registrar una serie en dos toques, descanso automático y récords personales. Los agentes se operan desde **Gentle Shell**: un coordinador (la sesión Agent de Gentle Shell) reparte el trabajo entre agentes de implementación (`opencode`, `antigravity` y `pi`), cada uno en su worktree de git dedicado y separado por fronteras de Clean Architecture, para que el trabajo en paralelo nunca choque en archivos compartidos.

Este documento está en español porque lo lee el dueño del proyecto. El código, los comentarios, los tests y los mensajes de commit van en inglés. Los títulos y descripciones de los PR van en español.

## 1. Resumen del proyecto y stack

| Capa | Elección | Notas |
|---|---|---|
| Runtime y lenguaje | Expo SDK 58 + TypeScript (`strict`) | Node 26 (`npm` / `npx`) sobre Linux (CachyOS) |
| Rutas | Expo Router (`app/**`) | Basadas en archivos, con rutas tipadas |
| Persistencia nativa | `expo-sqlite` + Drizzle ORM | Almacenamiento local; la UI sólo consume las interfaces de repositorio |
| Persistencia web | `drizzle-orm/sqlite-proxy` + `wa-sqlite` sobre OPFS | Asíncrona, sin `SharedArrayBuffer` ni cabeceras de aislamiento |
| Web (PWA) | Export estático de Metro, salida SPA | `app.json` → `web.bundler: "metro"`, `output: "single"` |
| UI y motion | Tokens propios (`design/tokens/tokens.ts`), `@expo/ui`, Reanimated, `expo-haptics`, `expo-keep-awake` | Tema sólo oscuro (`#0A0B0D`, acento lima `#C6FF00`), blancos de toque ≥ 56 px |
| Testing | Jest + React Native Testing Library + Maestro | Android (`adb` + emulador o dispositivo) es el destino principal de build y prueba. Baseline: **48 suites / 354 tests** |
| Destinos | APK propio de Android (JDK 21) + PWA instalada en iPhone | El iPhone es el dispositivo de uso diario; la PWA evita las cuentas de desarrollador |

## 2. Topología de worktrees y operación desde Gentle Shell

Un solo checkout canónico en `main` y un worktree por agente de implementación. Nadie escribe en el canónico.

| Agente | Dónde corre | Worktree | Rama de trabajo | Superficie de edición permitida | Rol |
|---|---|---|---|---|---|
| Coordinador (`GS`) | Pestaña Agent de Gentle Shell | `/home/samrdx/Proyectos/goat` (sólo lectura) | — | `AGENTS.md` y `odd/**`, escritos en la rama del worktree que recibe la tarea, antes de despacharla | Escribe las tareas (`odd/tasks/*.md`), las despacha, revisa los diffs de cada worktree, corre la verificación y prepara los PR con aprobación humana. Lanza subagentes acotados a un worktree cuando hace falta |
| `opencode` (OC) | Terminal de Gentle Shell | `/home/samrdx/Proyectos/goat-opencode` | `worktree/opencode` o la rama de su tarea (`web/*`) | `app/**`, `scripts/**`, `public/**`, `docs/**`, la columna Commit de su propio `odd/tasks/*.md`, `.github/workflows/**`, `package.json`, `metro.config.js`, `src/data/repositories/*.ts` (sólo interfaces), flujos E2E | Rutas de Expo Router, build y deploy web, contratos de repositorio y tema, integración de ramas |
| `antigravity` (agy) | Terminal de Gentle Shell | `/home/samrdx/Proyectos/goat-agy` | `worktree/agy` o la rama de su tarea | `design/**`, `src/ui/**`, `src/features/**`, `__tests__/ui/**`, `__tests__/features/**` | Sistema de diseño y UI: primitivas, microinteracciones con Reanimated y vistas de feature contra las interfaces de repositorio. Cero ediciones de SQLite o schema |
| `pi` | Pestaña Agent de Gentle Shell (cuando haga falta) | `/home/samrdx/Proyectos/goat-pi` | `worktree/pi` o la rama de su tarea | `src/domain/**`, `src/data/**` (implementaciones), `drizzle/**`, `__tests__/domain/**`, `__tests__/data/**` | Dominio y backend local: lógica pura en TypeScript, schema y migraciones de Drizzle, repositorios y sus tests en SQLite en memoria. Cero ediciones de UI |

### Cómo se operan los agentes

Todo corre dentro de **Gentle Shell**, en el workspace `goat`:

- **Dos terminales fijas:** `opencode` en `goat-opencode` y `agy` en `goat-agy`. Se abren con el botón Terminal y `cd ~/Proyectos/goat-<agente> && <agente>`. Nunca se lanzan desde el canónico.
- **Pestañas Agent:** el coordinador, más las que se sumen (por ejemplo `pi` en `goat-pi`). Las pestañas Agent pueden crecer; las terminales siguen siendo dos.
- **Ciclo de una tarea:** el coordinador escribe `odd/tasks/<feature>.md` y lo commitea en la rama de trabajo del worktree destino; el humano pega en la terminal del agente la línea de despacho que le da el coordinador («Leé `AGENTS.md` y `odd/tasks/<feature>.md` hasta `## Log` y ejecutá T1…»); el agente commitea por tarea y completa la columna Commit; el coordinador revisa el diff, corre `npm run verify` y prepara el PR cuando el humano lo aprueba.
- El coordinador registra los worktrees en su sesión, así `/gentle:changes` muestra los cambios sin commitear de cada agente.
- Cada rama de trabajo arranca desde `origin/main`, no desde la rama de otro. En el remoto sólo vive `main` más las ramas con trabajo abierto; una rama mergeada se borra.
- Un worktree recién creado **no tiene `node_modules`**: sin `npm ci` ahí, `npm run verify` falla con un `tsc: orden no encontrada` que no tiene nada que ver con el código.
- La topología de git (crear, mover o borrar worktrees y ramas) la decide el humano; el coordinador la ejecuta sólo con su autorización explícita. Los agentes de implementación no corren `git worktree`.
- `git push` va **sólo a la rama propia**. Nunca a `main`.

### Por qué no separamos por iOS y Android

Expo comparte cerca del 98 % del código entre plataformas. Asignar un agente a iOS y otro a Android obligaría a ambos a editar `src/ui/**`, `src/features/**` y `app/**` al mismo tiempo, con conflictos de merge continuos. Separar por fronteras de Clean Architecture (`data/domain` vs `design/ui/features` vs `app/integración`) garantiza cero solapamiento de archivos y mantiene la UI desacoplada de SQLite.

Lo mismo aplica al objetivo web: **no es una cuarta plataforma con su propio agente**, es una etapa más dentro de las mismas superficies.

## 3. Protocolo contract-first

1. **Congelar contratos en `main`.** El coordinador decide el contrato y `opencode` define o actualiza los contratos compartidos (`design/tokens/tokens.ts`, `src/ui/theme.ts`, las interfaces en `src/data/repositories/*.ts`) en `main`, y los otros dos arrancan desde ese mismo SHA.
2. **Ejecución en paralelo.** `pi` (dominio, SQLite con Drizzle y tests de datos) y `antigravity` (sistema de diseño, UI de features y tests de componentes) trabajan a la vez dentro de sus superficies estrictas.
3. **Integración y verificación.** El coordinador revisa cada rama, corre `npm run verify` sobre el resultado y prepara el PR; si hace falta una rama de integración, la arma `opencode` en su worktree. **Nadie abre ni mergea un PR sin aprobación humana explícita.**
4. **Etiquetas de autoría.** Cada commit se rotula con el agente que lo trabajó: `GS` (coordinador de Gentle Shell), `OC`, `pi` o `agy`. La etiqueta sigue al dueño del slice declarado en la línea `Route:` de su `odd/tasks/*.md`, nunca a quien corrió `git push`: un slice que hace el coordinador es `GS` aunque toque `src/data/**`. El mapa commit por commit vive en `odd/STATUS.md` y aparece como prefijo del hash en la sección `## Commits` del PR. Nunca se agrega a los mensajes de commit ni a los títulos de PR, porque `goat-pr` prohíbe la atribución ahí.

## 4. Registro de skills del proyecto (`.agents/skills/`)

Todas las skills del proyecto viven como archivos autocontenidos en `.agents/skills/<nombre>/SKILL.md`, así cada worktree comparte el mismo set sin symlinks roscados. Antes de ejecutar una tarea de ese dominio, el agente —y cualquier subagente que lance— carga el `SKILL.md` correspondiente:

| Skill | Agentes | Cuándo cargarla |
|---|---|---|
| `goat-design` | `antigravity`, `opencode` | Antes de escribir o revisar cualquier pantalla, primitiva, estilo, token o regla de accesibilidad de Goat |
| `design-mobile-apps` | `antigravity`, `opencode` | Al diseñar pantallas mobile, explorar layouts o traducir especificaciones de diseño a React Native |
| `brainstorming` | `opencode`, `pi`, `antigravity` | Antes de ideación creativa, exploración de una feature nueva o diseño de comportamiento de un componente |
| `vercel-react-native-skills` | `antigravity`, `opencode` | Al construir componentes React Native, optimizar `FlashList` o aplicar buenas prácticas mobile |
| `animate-expo` | `antigravity` | Al implementar timers de Reanimated, transiciones spring/timing, gestos y feedback con `expo-haptics` |
| `expo-ui` | `antigravity`, `opencode` | Al usar primitivas nativas de `@expo/ui` (BottomSheet, pickers, switches, sliders, listas agrupadas) |
| `expo-native-ui` | `antigravity`, `opencode` | Al construir pantallas con sensación nativa, colores semánticos, controles nativos y layouts responsivos |
| `expo-router` | `opencode`, `antigravity` | Al conectar rutas por archivo, tabs, segmentos dinámicos (`workout/[id]`, `exercise/[id]`), modales y headers en `app/**` |
| `expo-dev-client` | `opencode` | Al construir o configurar un dev client de Android, o depurar builds nativos de Expo |
| `expo-examples` | `opencode`, `pi`, `antigravity` | Al buscar patrones canónicos de `expo/examples` para SQLite, Reanimated, Router o SDKs de terceros |
| `drizzle-orm-patterns` | `pi`, `opencode` | Al definir schemas, índices, relaciones, consultas tipadas, transacciones y migraciones de Drizzle con `expo-sqlite` |
| `react-native-testing` | `antigravity`, `pi`, `opencode` | Al escribir o arreglar tests de componentes y hooks con Jest + RNTL |
| `limrun-maestro-testing` | `opencode` | Al escribir, depurar o ejecutar flujos E2E de Maestro |
| `agent-browser` | `opencode`, `antigravity` | Al automatizar verificaciones en navegador, inspeccionar previews o extraer datos de referencia de UI |
| `find-skills` | `opencode` | Al descubrir e instalar skills adicionales en `.agents/skills/` con `npx skills` |
| `goat-pr` | `antigravity`, `pi`, `opencode` | Obligatoria: preparar, verificar y publicar Pull Requests **en español**, después de autorización humana explícita |

## 5. Checklist de pre-vuelo para cada agente

- [ ] **Respondé en español rioplatense, siempre: cada agente, cada turno, cada reporte.** El código, los comentarios, los tests y los mensajes de commit van en inglés; los títulos y descripciones de PR van en español. Que este documento esté en español no exime de la regla de los artefactos, y que el código esté en inglés no exime de la conversación.
- [ ] Verificá que el worktree (`pwd` y `git branch --show-current`) coincida con tu identidad asignada (`opencode`, `pi` o `antigravity`).
- [ ] Confirmá que cada archivo que pensás tocar cae dentro de tu **superficie de edición permitida** de la sección 2.
- [ ] Si el worktree es nuevo, corré `npm ci` antes de cualquier verificación.
- [ ] Leé los `SKILL.md` que correspondan de `.agents/skills/` antes de escribir código.
- [ ] Nunca crees ni publiques un Pull Request sin aprobación humana explícita. Cuando la tengas, invocá `goat-pr` y asegurate de que títulos y descripciones estén en español.
- [ ] Nunca importes `expo-sqlite` ni Drizzle dentro de `src/ui/**`, `src/features/**` o `app/**`: consumí sólo las interfaces de repositorio de `src/data/repositories/`.

## 6. Contrato de testing

La estrategia completa vive en `docs/testing-strategy.md`. Lo no negociable para cada agente:

- Todo elemento interactivo lleva `accessibilityRole` + `accessibilityLabel` (en español) + un `testID` en kebab-case con la forma `{pantalla-o-componente}-{elemento}`.
- Las consultas de RNTL prefieren `getByRole` / `getByLabelText`; `getByTestId` es el último recurso.
- El agente que escribe código de producción escribe sus tests en el mismo commit. `opencode` rechaza una rama cuyo dueño salteó tests en vez de completarlos después.
- Todo texto numérico afirma `fontVariant: ['tabular-nums']`.
- `npm run verify` incluye el UI gate determinista (`npm run lint:ui`): sin hex literales, sin SQLite en la capa de UI, sin geometría numérica cruda, y todo `Pressable` con rol, etiqueta en español y testID. Regla por regla en `docs/design-review.md`.
- Baseline de referencia: **48 suites / 354 tests** (medido en `main` `613ce62`). Un cambio no puede bajarlo.
- Un cambio de UI no está terminado porque `npm run verify` pase. Capturá las pantallas tocadas en tres anchos (`npm run design:capture -- <pantalla>`), juzgalas contra las doce comprobaciones de `docs/design-review.md`, y arreglá las tres peores fallas antes de mergear. Una pantalla que nadie miró es un defecto, no un valor por defecto.

## 7. Contrato de navegación y flujo

Reglas completas: `docs/ux-flow-rules.md`. Obligatorias para cada agente:

- **Sin callejones sin salida.** Toda ruta abierta con `router.push` conserva su header con control de volver, o renderiza su propio cierre visible. Ocultar `headerShown` sin eso es un defecto.
- **Volver nunca destruye trabajo.** La sesión activa vive en SQLite desde la primera serie; salir de una pantalla no puede descartarla.
- **Dos toques para registrar, cero tipeo para corregir.** Confirmar una serie es un toque. Corregir un valor abre el `ValueSheet`, que reutiliza `Stepper` con el valor actual precargado.
- **Los controles inline tienen que ganarse el espacio.** Un control puede sumarse a `SetRow` sólo si mantiene cada blanco en 56 dp dentro de la fila de 64 dp a 411 dp de ancho. Hoy la fila ya está llena.

## 8. Objetivo web (PWA en iPhone)

El objetivo no es publicar en tiendas: es usar la app en el gimnasio desde el iPhone, **sin red y sin cuentas de desarrollador**. La PWA instalada en la pantalla de inicio es el único camino que cumple las tres condiciones.

Etapas, cada una con su PR:

| # | Etapa | Estado |
|---|---|---|
| 1 | Build web (Metro, SPA, wasm de SQLite entre los assets) | mergeada (#18) |
| 2 | Offline: service worker + fotos de ejercicio empaquetadas | mergeada (#19) |
| 3 | Base de datos en el navegador | mergeada (#20) |
| 4 | Deploy en GitHub Pages (`/goat/`) + instalación en iPhone (manifest + iconos) | mergeada (#27, #29) y desplegada en https://samrdx.github.io/goat/; falta probarla en el iPhone |
| 5 | Pantalla encendida y aviso de descanso | pantalla encendida mergeada (#22) |
| 6 | Export/import desde el iPhone | backup web mergeado (#25); falta probarlo en el iPhone |

La unidad transversal de **avisos de error** (`Alert.alert` no existe en web) se mergeó en #21: un guardado fallido ya se ve en el navegador.

Decisiones ya tomadas, para no repetir el análisis:

- **La base en web NO usa el camino síncrono de `expo-sqlite`.** Ese camino bloquea el hilo principal sobre un worker con `SharedArrayBuffer`, exige que el servidor mande `Cross-Origin-Opener-Policy` y `Cross-Origin-Embedder-Policy`, y **GitHub Pages no permite cabeceras propias**. Se verificó en un navegador real: el worker recibe `open` y nunca responde.
- **La vía es `drizzle-orm/sqlite-proxy` + `wa-sqlite` sobre OPFS**, asíncrona y sin cabeceras especiales. Los repositorios y sus tests no se tocan: hablan drizzle, no el driver.
- **`Alert.alert` no existe en web.** Todo aviso crítico necesita su implementación web; si no, el usuario no se entera de un guardado fallido.
