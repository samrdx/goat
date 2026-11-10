# Estado del proyecto Goat

Última actualización: 2026-11-06. Punta: `main` en `4ba928e`, 122 commits. Último PR mergeado: #13.

Este documento es de orientación: qué está hecho, qué está en vuelo y qué falta decidir.
Las specs de cada slice viven en `odd/tasks/*.md` (en inglés, como el código).

## Dónde está el código

| Rama | PR | Diff vs `main` | Estado |
|---|---|---|---|
| `main` | — | — | publicado hasta #13 |
| `feat/phase-11-session-polish` | #14 | 10 archivos, +417/−68 = 485 líneas | PR abierto, punta |

Ningún otro PR está abierto. Las ramas de las fases 5 a 10 siguen en el remoto pero ya están
todas mergeadas en `main`: #6, #7, #8 (integración de las fases 5 a 8), #9, #10, #11, #12 y #13.

Las ramas de agente apuntan todas a contenido que ya está en `main`:
`samrdx/pi` a `4ba928e`, `samrdx/agy` a `647afa3`. No tienen trabajo ausente.

## Abreviaturas de autoría

| Sigla | Agente | Superficie que firma |
|---|---|---|
| `OC` | opencode | `app/**`, `odd/**`, `design/**`, contratos en `src/data/repositories/*.repository.ts`, `scripts/**`, config raíz, merges e integración |
| `pi` | pi | `src/data/**` (implementaciones), `src/domain/**`, `drizzle/**`, `__tests__/data/**` |
| `agy` | antigravity | `src/ui/**`, `src/features/**`, `__tests__/ui/**`, `__tests__/features/**` |

La sigla sigue al dueño de la slice, declarado en la línea `Route:` de su `odd/tasks/*.md`,
no a quién ejecutó el `git push`. Un slice inline es `OC` aunque toque `src/data/**`; un
slice delegado a `pi` es `pi` aunque el merge lo haga `OC`.

El mapa commit por commit de las fases 5 a 8 quedó registrado en el historial de este
documento (commit `5aed3eb`). De la fase 9 en adelante la etiqueta de cada commit se
reconstruye con `git log` y el `Route:` de su spec; no se deduce del `git push`.

## Qué funciona hoy

Verificado **en el emulador Android** (Pixel 7, dev client + Metro), no solo en tests:

- Sesión activa: agregar ejercicios, steppers, confirmar serie, corregir, descanso con deadline de reloj.
- Varias sesiones abiertas a la vez: se abren desde el picker por id, se retoman y se borran desde Inicio y desde Historial, y borrar reconstruye los récords del ejercicio.
- Sesiones abandonadas se cierran solas: al abrir la app, una sesión sin series hace más de 12 h se descarta, y una con series se cierra en su última serie.
- Historial con volumen y duración real: la duración termina en la última serie registrada, no en el momento de tocar "Terminar". Las sesiones sin series no se muestran.
- Rutinas guardadas **sobreviven al cierre del proceso**: se creó una rutina, se mató la app con `am force-stop`, se reabrió y el hub mostró "Mis rutinas (1)".
- PRs recalculados al cerrar sesión, y también cuando el cierre lo provoca el abandono.
- Export/import JSON con `savedRoutines` y compatibilidad con archivos viejos.
- Vibración por serie confirmada, vibración al terminar el descanso, pantalla despierta durante la sesión.
- Explorador de programas con catálogo de 12 programas y fuente declarada.
- Detalle de sesión por id, con error de lectura distinguido de un id que no existe.

Verificado solo **en tests** (el dispositivo no lo puede discriminar):

- Scope de `keep-awake`: el flag `KEEP_SCREEN_ON` aparece en la ventana incluso en Hoy y sin el hook montado, así que el emulador no sirve como prueba. Vale el test.
- Los avisos de fallo (borrar, `Repetir`, guardar una serie) y las guardas contra doble toque: en el iPhone no se probaron.
- El rollback de cada escritura transaccional, incluido el caso en que SQLite ya revirtió por su cuenta.

## Fases de `PLAN.md`

| Fase | Estado |
|---|---|
| 0 — Design Foundation | completada |
| 1 — Expo + TS + Router + Drizzle | completada |
| 2 — Schema, repositorios, catálogo | completada |
| 3 — Sesión activa + logging + descanso | completada, una sesión real de gym pendiente de repetir |
| 4 — Historial + PRs + detalle | completada |
| 5 — Pulido: haptics, export/import, Maestro E2E | completada: el E2E corre el loop completo en un emulador, con reporte e historial (#9) |
| 6 — Escala (sync, publicación) | no arrancada, por diseño |

## Verificación

```
npm run verify     # tsc + biome + UI gate + jest
```

Baselines medidos, no estimados:

| Árbol | Suites / tests |
|---|---|
| `main` en `4ba928e` | 41 suites / 278 tests, UI gate limpio |
| `feat/phase-11-session-polish` en `f17e2e7` | 42 suites / 293 tests, UI gate limpio |

El UI gate (`scripts/lint-ui.mjs`) es duro a propósito: sin hex literals, sin geometría
numérica cruda, sin SQLite en la capa UI, y todo `Pressable` con rol, label en español y testID.

Un worktree recién creado no tiene `node_modules`: sin `npm ci` ahí `npm run verify` falla en
`tsc: orden no encontrada`, no por el código.

## En vuelo / próximo

1. **#14 — pulido de sesión** (fase 11): lecturas de entrenamientos terminados, aviso cuando una serie no se guarda, guarda contra doble toque en `Repetir último`, helper único de transacción con rollback honesto. Verificado en su árbol; mergea el dueño.
2. **Revisión nativa de #14 pendiente.** `review-b70b66af04693db3` quedó `unavailable` porque el relay del revisor agotó la cuota (`Claude quota exceeded`, reset 02:30 America/Santiago) antes de que ninguna lente enviara. No se reconoció nada ni se consumió autoridad: STATUS ofrece los mismos tres slots atados y se pueden colectar después del reset sin abrir un lineage nuevo.
3. **Verificación en dispositivo** de los avisos y del doble toque, que hoy solo tienen cobertura de tests.

## Decisiones abiertas

- Toggle de calentamiento en el `ValueSheet` (columna y filtro ya existen; falta el control).
- El helper de transacción se traga cualquier error de `ROLLBACK`, no solo "no hay transacción activa". Es preexistente: una transacción trabada igual falla fuerte en la escritura siguiente.
- Un `COMMIT` que falla no está probado.

## Cómo se trabaja

- Tres worktrees con superficies disjuntas: `opencode` (integración, `app/**`, `odd/**`, contratos), `pi` (`src/data/**`, `src/domain/**`, `drizzle/**`), `antigravity` (`design/**`, `src/ui/**`, `src/features/**`).
- Cada commit se rotula con la sigla del agente que lo trabajó: `OC`, `pi` o `agy`. La tabla de **Abreviaturas de autoría** es la fuente de verdad; no se deduce del `git push`.
- Contratos se congelan en `main` y los tres arrancan del mismo SHA antes de paralelizar.
- Cada agente commitea en su rama y no pushea; la integración y los PRs los hace `opencode` con aprobación humana.
