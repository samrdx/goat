# Estado del proyecto Goat

Última actualización: 2026-12-07. Punta: `main` en `e4284f9`. Último PR mergeado: #29.

Este documento es de orientación: qué está hecho, qué está en vuelo y qué falta decidir.
Las specs de cada slice viven en `odd/tasks/*.md` (en inglés, como el código).

## Dónde está el código

| Rama | PR | Diff vs `main` | Estado |
|---|---|---|---|
| `main` | — | — | publicado hasta #29; la PWA vive en https://samrdx.github.io/goat/ |

No hay PRs abiertos (`gh pr list --state open` vacío, 2026-11-14). Tras #15 se mergeó #16
(`77b019c`: rollback honesto, calentamiento en `ValueSheet`, docs reconciliadas) y después la
**línea web**, cinco slices squash-mergeados, todos ya en `main`:

| PR | SHA | Contenido |
|---|---|---|
| #18 | `b39a934` | build(web): export SPA con Metro (`app.json` web `output: "single"`, `metro.config.js` con `wasm` en `assetExts`, `@expo/metro-runtime`) |
| #19 | `9f1705d` | offline real: service worker sin dependencias (`public/sw.js`), 118 fotos del catálogo empaquetadas (`assets/exercises/`), precache del build completo |
| #20 | `5282f2b` | base en el navegador: `wa-sqlite` sobre OPFS en un worker dedicado + `drizzle-orm/sqlite-proxy`, cola de transacciones (`src/data/web/*`, `src/data/client.web.ts`) |
| #21 | `669dbd1` | avisos visibles en web: capa `src/ui/app-alert.ts` / `app-alert.web.ts` para los 13 avisos que `Alert.alert` silenciaba |
| #22 | `b7e85dc` | wakelock web: split `src/features/workout/keep-awake.ts` / `keep-awake.web.ts` con la Screen Wake Lock API; el re-export nativo queda idéntico, fijado por test |
| #27 | `311dd26` | etapa 4, parte 1: build bajo `/goat/` (`GOAT_BASE_URL`, `app.config.js`, validador `scripts/check-dist-subpath.mjs`), manifest, íconos y meta tags de iOS; `AGENTS.md` pasa a Gentle Shell |
| #29 | `e4284f9` | etapa 4, parte 2: workflow `.github/workflows/web-pages.yml` (permisos de Pages sólo en `deploy`), `404.html` = shell para links profundos, `sw.js` nunca cachea una navegación fallida; reemplaza a #28, que GitHub cerró al borrarse su base |
| #24 | `cab78c9` | fix(ui,web): split `src/ui/svg-a11y.{ts,web.ts}` para que `accessible={false}` nunca llegue al DOM `<svg>` (rompía cada ícono en el navegador) |

Desde el 2026-12-07 en el remoto sólo vive `main` más las ramas con trabajo abierto: las ramas mergeadas, `samrdx/*`, `worktree/*` remotas e `integration/web-preview` se borraron (SHAs anotados por el coordinador).

Tras la línea web llegó el **batch session-names** (#25 `d538e56`, squash-mergeado el 2026-11-29,
`size:exception` aceptada por el humano): nombres de sesión con `renameSession` y la primera migración
de columna aditiva del proyecto, acciones en Historial vía el detalle, microloading 2,5/1/0,5 kg en
`ValueSheet`, nota fijada por ejercicio, y export/import de respaldo que en el navegador de verdad
descarga y lee archivos. Un commit verify-green por tarea; el mapa vive en `odd/tasks/session-names.md`.
Siglas: slices implementados inline por la sesión orquestadora, por lo tanto `OC` según la regla del
documento (no se deducen del `git push`).

Las ramas de agente apuntan a `main` (`d538e56`, fast-forward el 2026-11-29) y no tienen trabajo ausente:
`samrdx/pi` y `samrdx/agy` (verificado con `git merge-base --is-ancestor` vía push fast-forward, 2026-11-14).

**Deuda documental:** la línea web (#18–#22) no tiene documento `odd/tasks/*.md`, así que las filas
de la tabla anterior no llevan sigla de autoría (`Route:` pendiente, no se deduce del `git push`).
#22 lo implementó la sesión orquestadora desde el worktree de antigravity.

## Abreviaturas de autoría

| Sigla | Agente | Superficie que firma |
|---|---|---|
| `GS` | coordinador (pestaña Agent de Gentle Shell) | `AGENTS.md`, `odd/**` (tareas y estado), slices que hace él mismo; desde el 2026-12-07 |
| `OC` | opencode | `app/**`, `odd/**`, `design/**`, contratos en `src/data/repositories/*.repository.ts`, `scripts/**`, config raíz, merges e integración |
| `pi` | pi | `src/data/**` (implementaciones), `src/domain/**`, `drizzle/**`, `__tests__/data/**` |
| `agy` | antigravity | `src/ui/**`, `src/features/**`, `__tests__/ui/**`, `__tests__/features/**` |

La sigla sigue al dueño de la slice, declarado en la línea `Route:` de su `odd/tasks/*.md`,
no a quién ejecutó el `git push`. Un slice que hace el coordinador es `GS` aunque toque `src/data/**` (antes del 2026-12-07, los inline se firmaban `OC`); un
slice delegado a `pi` es `pi` aunque el merge lo haga `OC`.

El mapa commit por commit de las fases 5 a 8 quedó registrado en el historial de este
documento (commit `5aed3eb`). De la fase 9 en adelante la etiqueta de cada commit se
reconstruye con `git log` y el `Route:` de su spec; no se deduce del `git push`.

## Qué funciona hoy

Verificado **en el emulador Android** (Pixel 7, dev client + Metro), no solo en tests:

- Sesión activa: agregar ejercicios, steppers, confirmar serie, corregir, descanso con deadline de reloj (`src/features/workout/workout-screen.tsx:64`, haptics en `src/features/workout/gym-feedback.ts`, hook de keep-awake en `src/features/workout/workout-screen.tsx:45`).
- Varias sesiones abiertas a la vez: se abren desde el picker por id, se retoman y se borran desde Inicio y desde Historial, y borrar reconstruye los récords del ejercicio (`src/data/repositories/session.repository.impl.ts:181-208`).
- Sesiones abandonadas se cierran solas: al abrir la app, una sesión sin series hace más de 12 h se descarta, y una con series se cierra en su última serie (`src/data/repositories/session.repository.impl.ts:181` y `closeAbandonedSessions`, mismo archivo).
- Historial con volumen y duración real: la duración termina en la última serie registrada, no en el momento de tocar "Terminar" (comentario de `closeAbandonedSessions`, `src/data/repositories/session.repository.impl.ts:210`). Las sesiones sin series no se muestran.
- Rutinas guardadas **sobreviven al cierre del proceso**: se creó una rutina, se mató la app con `am force-stop`, se reabrió y el hub mostró "Mis rutinas (1)".
- PRs recalculados al cerrar sesión, y también cuando el cierre lo provoca el abandono (`rebuildPersonalRecords` en `src/data/repositories/session.repository.impl.ts:199,290`).
- Export/import JSON con `savedRoutines` y compatibilidad con archivos viejos (`src/data/backup.ts:21`, tests en `__tests__/data/backup.test.ts:97,113`).
- Vibración por serie confirmada, vibración al terminar el descanso, pantalla despierta durante la sesión (`src/features/workout/gym-feedback.ts`, `src/features/workout/workout-screen.tsx:18,331`).
- Explorador de programas con catálogo de 12 programas y fuente declarada (`src/features/routines/routines-data.ts:57-773`, 12 entradas; `ProgramSource` en `src/features/routines/routines-data.ts:17`).
- Detalle de sesión por id, con error de lectura distinguido de un id que no existe (`app/session/[id].tsx`, `src/features/session-detail/session-detail-screen.tsx`).
- Inicio e Historial leen solo entrenamientos terminados: `listFinishedSessions` reemplaza la lectura que antes se ensanchaba con la cantidad de sesiones abiertas (`src/features/today/today-screen.tsx:52`, `src/features/history/history-screen.tsx:36`).

Verificado solo **en tests** (el dispositivo no lo puede discriminar):

- Scope de `keep-awake`: el flag `KEEP_SCREEN_ON` aparece en la ventana incluso en Hoy y sin el hook montado, así que el emulador no sirve como prueba. Vale el test.
- Los avisos de fallo (borrar, `Repetir`, guardar una serie) y las guardas contra doble toque: en el iPhone no se probaron.
- Que un guardado fallido conserve el borrador, no arranque el descanso y no vibre.
- El rollback de cada escritura transaccional, incluido el caso en que SQLite ya revirtió por su cuenta.
- El toggle de calentamiento del `ValueSheet`: UI testeada (`__tests__/features/workout-screen.test.tsx:160`) y persistida vía `updateSet` (`src/data/repositories/session.repository.impl.ts:493-494`). Nadie lo probó en el emulador ni en el iPhone; quedó registrado aquí el 2026-11-11 al reconciliar el backlog, que lo tenía como "falta el control".

## Fases de `PLAN.md`

| Fase | Estado |
|---|---|
| 0 — Design Foundation | completada |
| 1 — Expo + TS + Router + Drizzle | completada |
| 2 — Schema, repositorios, catálogo | completada |
| 3 — Sesión activa + logging + descanso | completada, una sesión real de gym pendiente de repetir |
| 4 — Historial + PRs + detalle | completada |
| 5 — Pulido: haptics, export/import, Maestro E2E | completada: el E2E corre el loop completo en un emulador, con reporte e historial (#9) |
| Web (fuera de `PLAN.md`, PRs #18–#22) | completada en código: SPA export, offline con service worker, SQLite en el navegador, avisos y wakelock. Sin verificación en navegador real todavía |
| 6 — Escala (sync, publicación) | no arrancada, por diseño |

## Verificación

```
npm run verify     # tsc + biome + UI gate + jest
```

Baselines medidos, no estimados:

| Árbol | Suites / tests |
|---|---|
| `main` en `0fbd4d6` (contenido de #14) | 42 suites / 293 tests, UI gate limpio |
| `main` en `4ba928e`, antes de #14 | 41 suites / 278 tests, UI gate limpio |
| `main` en `10e595f` (contenido de #15, mismo código que #14) | 42 suites / 293 tests, UI gate limpio (medido 2026-11-11) |
| `main` en `b7e85dc` (línea web #18–#22 completa) | 47 suites / 323 tests, UI gate limpio (medido 2026-11-14) |
| `main` en `d538e56` (batch session-names #25) | 49 suites / 354 tests, UI gate limpio (medido 2026-11-29) |
| `main` en `613ce62`, recontado con `npm ci` limpio | 48 suites / 354 tests; `app-alert.test.tsx` se cae por timeout de 5 s bajo carga y pasa solo (medido 2026-12-07) |
| árbol de #29 (`864b614`, idéntico a `e4284f9`) | 51 suites / 382 tests, UI gate limpio (medido 2026-12-07) |
| `web/4-followups` sobre `e4284f9` | 51 suites / 384 tests, UI gate limpio (medido 2026-12-07) |
| `fix/app-alert-flake` sobre `e4284f9` | 51 suites / 382 tests, tres corridas seguidas sin fallas (medido 2026-12-07) |

El UI gate (`scripts/lint-ui.mjs`) es duro a propósito: sin hex literals, sin geometría
numérica cruda, sin SQLite en la capa UI, y todo `Pressable` con rol, label en español y testID.

Un worktree recién creado no tiene `node_modules`: sin `npm ci` ahí `npm run verify` falla en
`tsc: orden no encontrada`, no por el código.

## En vuelo / próximo

1. **Etapa 4 desplegada; falta el iPhone.** El deploy a Pages corrió con `workflow_dispatch` (run `47904122147`, build y deploy en verde): `/goat/`, el manifest y `sw.js` dan 200, y `/goat/history` responde 404 con el shell, que renderiza Historial y registra el service worker con scope `/goat/` (comprobado en navegador). Falta instalarla en el iPhone y probar offline (S5 de `odd/tasks/web-4-install.md`).
2. **El push de #29 a `main` no disparó el workflow.** GitHub no registró ninguna ejecución para `e4284f9` aunque el workflow está activo; se desplegó a mano. Comprobar en el próximo merge que el push lo dispare.
3. **Seguimientos de la etapa 4, resueltos en la primera orquestación en paralelo:** `opencode` (rama `web/4-followups`) agregó los tests del service worker para la navegación fallida sin shell en caché y para el redirect opaco, que ahora pasa sin cachearse (`8fc55a2`), y fijó las actions del workflow a SHA (`e2cbf24`; cada SHA coincide con su tag `v4`/`v3`). `agy` (rama `fix/app-alert-flake`) arregló la causa del timeout de `app-alert.test.tsx`: los getters perezosos de `react-native` se resolvían dentro del timeout del test (`588fd1b`); `npm run verify` pasó tres veces seguidas.
4. **Verificación en navegador: hecha con caveat.** La línea web y el batch se ejercitaron en Chromium automatizado (Playwright contra el dev server) y en Safari de iPhone por tunnel HTTPS. Caveat conocido y documentado: el banco de touches de react-native-web 0.21 puede desincronizarse en iOS Safari (issue #2964) y dejar los botones muertos hasta recargar; recargar arregla y los datos persisten en OPFS. Cada restart del tunnel regenera el subdominio `on.expo.app`.
5. **Verificación en iPhone pendiente (de #14):** los avisos de fallo y las guardas contra doble toque siguen sin probarse en el dispositivo (Expo Go).
6. **La revisión nativa de #14 quedó `unavailable` y se mergeó igual.** `review-b70b66af04693db3` no llegó a colectar ninguna lente porque el relay del revisor agotó la cuota (`Claude quota exceeded`, reset 02:30 America/Santiago). No se reconoció nada ni se consumió autoridad. Queda como el caso a repetir cuando haya cuota.
7. **Deuda documental de la línea web:** #18–#22 no tiene documento `odd/tasks/*.md`; las siglas de autoría de su mapa de commits quedan pendientes (ver la tabla en «Dónde está el código»). `integration/web-preview` quedó obsoleta como referencia.
8. **E2E:** el workflow de GitHub se retiró porque nunca logró levantar un emulador (`e8f2d60`). Hoy el loop se corre en esta máquina con `npm run e2e` y `npm run e2e:daily`, y el reporte se abre con `npm run e2e:history`.

## Decisiones abiertas

- El helper de transacción se traga cualquier error de `ROLLBACK`, no solo "no hay transacción activa". Es preexistente y deliberado según su propio comentario: una transacción trabada igual falla fuerte en la escritura siguiente (`src/data/repositories/session.repository.impl.ts:19-30`).
- Un `COMMIT` que falla no está probado (ningún test cubre el fallo de `COMMIT`; `grep -rn COMMIT __tests__/data` no devuelve resultados, 2026-11-11).

## Cómo se trabaja

- Los agentes se operan desde **Gentle Shell** (`AGENTS.md` §2): el coordinador (`GS`) es una pestaña Agent en el canónico; `opencode` y `agy` corren en dos terminales fijas en sus worktrees; `pi` se suma como pestaña Agent en `goat-pi` cuando haga falta.
- Cada commit se rotula con la sigla del agente que lo trabajó: `GS`, `OC`, `pi` o `agy`. La tabla de **Abreviaturas de autoría** es la fuente de verdad.
- El coordinador escribe y commitea `odd/tasks/<feature>.md` en la rama del worktree destino, el humano pega la línea de despacho en la terminal del agente, y el coordinador revisa, verifica y prepara los PR con aprobación humana.
