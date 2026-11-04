# Estado del proyecto Goat

Última actualización: 2026-11-04. Punta de la cadena: `feat/phase-8-session-lifecycle` (PR #7).

Este documento es de orientación: qué está hecho, qué está en vuelo y qué falta decidir.
Las specs de cada slice viven en `odd/tasks/*.md` (en inglés, como el código).

## Dónde está el código

| Rama | PR | Commits vs `main` | Diff vs `main` | Autoría | Estado |
|---|---|---|---|---|---|
| `main` | — | — | `2d6bfe1` (PR #3) | `OC` | publicado |
| `feat/phase-5-rest-duration` | #4 | 4 | 19 archivos, +659/−15 | `OC` | PR abierto |
| `feat/phase-6-program-explorer` | #5 | 9 | 35 archivos, +1752/−75 | `OC` | PR abierto |
| `feat/phase-7-routines` | #6 | 24 | 59 archivos, +3677/−189 | `OC` · `pi` · `agy` | PR abierto |
| `feat/phase-8-session-lifecycle` | #7 | 29 | 67 archivos, +4314/−199 | `OC` | PR abierto, punta |

Los cuatro eslabones están pusheados y con PR abierto. Se mergean del más viejo al más nuevo:
#4 → #5 → #6 → #7. Nada toca `main` hasta que el dueño lo mergee.

## Abreviaturas de autoría

| Sigla | Agente | Superficie que firma |
|---|---|---|
| `OC` | opencode | `app/**`, `odd/**`, `design/**`, contratos en `src/data/repositories/*.repository.ts`, `scripts/**`, config raíz, merges e integración |
| `pi` | pi | `src/data/**` (implementaciones), `src/domain/**`, `drizzle/**`, `__tests__/data/**` |
| `agy` | antigravity | `src/ui/**`, `src/features/**`, `__tests__/ui/**`, `__tests__/features/**` |

La sigla sigue al dueño de la slice, declarado en la línea `Route:` de su `odd/tasks/*.md`,
no a quién ejecutó el `git push`. Un slice inline es `OC` aunque toque `src/data/**`; un
slice delegado a `pi` es `pi` aunque el merge lo haga `OC`.

| Slice | Commits | Autoría |
|---|---|---|
| Fase 5 — descanso configurable | `12f0f9d` `7008434` `fc6723e` `702f7a7` | `OC` |
| Fase 6 — explorador y catálogo | `67c33b1` `97a10f9` `8303df0` `c2149c6` `941161c` | `OC` |
| Fase 7 — contrato y docs | `d08c5d2` `532e2a8` `ad72b5f` | `OC` |
| Fase 7 — datos | `91a1695` `80bd71b` `96a729b` | `pi` |
| Fase 7 — UI | `b313770` `ebb6f09` `643f770` `19e7727` `102d9b4` | `agy` |
| Fase 7 — merges | `9569a23` `7b33a7e` `e17f24f` `7ef333c` | `OC` |
| Fase 8 — ciclo de sesión | `f9964da` `28e54d0` `19587f8` `b3f9d97` `647afa3` | `OC` |

## Qué funciona hoy

Verificado **en el emulador Android** (Pixel 7, dev client + Metro), no solo en tests:

- Sesión activa: agregar ejercicios, steppers, confirmar serie, corregir, descanso con deadline de reloj.
- Sesiones abandonadas se cierran solas: al abrir la app, una sesión sin series hace más de 12 h se descarta, y una con series se cierra en su última serie. En el emulador, la sesión fantasma de 96 h desapareció y Hoy volvió a ofrecer "Empezar entrenamiento".
- Historial con volumen y duración real: la duración termina en la última serie registrada, no en el momento de tocar "Terminar". Las sesiones sin series no se muestran.
- Rutinas guardadas **sobreviven al cierre del proceso**: se creó una rutina, se mató la app con `am force-stop`, se reabrió y el hub mostró "Mis rutinas (1)".
- Historial con volumen y duración; PRs recalculados al cerrar sesión.
- Export/import JSON con `savedRoutines` y compatibilidad con archivos viejos.
- Vibración por serie confirmada, vibración al terminar el descanso, pantalla despierta durante la sesión.
- Explorador de programas con catálogo de 12 programas y fuente declarada.

Verificado solo **en tests** (el device no lo puede discriminar):

- Scope de `keep-awake`: el flag `KEEP_SCREEN_ON` aparece en la ventana incluso en Hoy y sin el hook montado, así que el emulador no sirve como prueba. Vale el test.

## Fases de `PLAN.md`

| Fase | Estado |
|---|---|
| 0 — Design Foundation | completada |
| 1 — Expo + TS + Router + Drizzle | completada |
| 2 — Schema, repositorios, catálogo | completada |
| 3 — Sesión activa + logging + descanso | completada, una sesión real de gym pendiente de repetir |
| 4 — Historial + PRs + detalle | completada |
| 5 — Pulido: haptics, export/import, Maestro E2E | haptics y export/import hechos; **Maestro E2E pendiente** |
| 6 — Escala (sync, publicación) | no arrancada, por diseño |

## Verificación

```
npm run verify     # tsc + biome + UI gate + jest
```

Baseline actual en `feat/phase-7-contracts`: **32 suites / 173 tests**, UI gate limpio.
El UI gate (`scripts/lint-ui.mjs`) es duro a propósito: sin hex literals, sin geometría
numérica cruda, sin SQLite en la capa UI, y todo `Pressable` con rol, label en español y testID.

## En vuelo / próximo

1. **Maestro E2E** — flujo completo automatizado en emulador, criterio de terminado de Fase 5.
2. **Mergear la cadena** #4 → #5 → #6 → #7. Mergea el dueño; ningún agente lo hace. Lo que venga después se apila encima de la punta, no se reescribe sobre `main`.
3. **Follow-ups chicos** (de `pi`): el upsert de rutinas debería conservar `created_at` en la base, no en la pantalla.

## Decisiones abiertas

- Toggle de calentamiento en el `ValueSheet` (columna y filtro ya existen; falta el control).
- Aviso inline cuando falla el guardado de una serie (hoy el fallo se traga en silencio).

## Cómo se trabaja

- Tres worktrees con superficies disjuntas: `opencode` (integración, `app/**`, `odd/**`, contratos), `pi` (`src/data/**`, `src/domain/**`, `drizzle/**`), `antigravity` (`design/**`, `src/ui/**`, `src/features/**`).
- Cada commit se rotula con la sigla del agente que lo trabajó: `OC`, `pi` o `agy`. La tabla de **Abreviaturas de autoría** es la fuente de verdad; no se deduce del `git push`.
- Contratos se congelan en `main` y los tres arrancan del mismo SHA antes de paralelizar.
- Cada agente commitea en su rama y no pushea; la integración y los PRs los hace `opencode` con aprobación humana.
