# Estado del proyecto Goat

Última actualización: 2026-11-02. Rama de integración: `feat/phase-7-contracts`.

Este documento es de orientación: qué está hecho, qué está en vuelo y qué falta decidir.
Las specs de cada slice viven en `odd/tasks/*.md` (en inglés, como el código).

## Dónde está el código

| Rama | Commits vs `main` | Diff vs `main` | Estado |
|---|---|---|---|
| `main` | — | `2d6bfe1` (PR #3 mergeado) | publicado |
| `feat/phase-5-rest-duration` | 4 | 19 archivos, +659 | sin PR |
| `feat/phase-6-program-explorer` | 9 | 35 archivos, +1752 | sin PR |
| `feat/phase-7-contracts` | 24 | 59 archivos, +3677 | **integración actual** |
| `samrdx/pi` | 3 (dentro del stack) | — | worktree de datos |
| `samrdx/agy` | 5 (dentro del stack) | — | worktree de UI |

Nada del stack está pusheado ni tiene PR abierto. Los tres slices se apilan en orden.

## Qué funciona hoy

Verificado **en el emulador Android** (Pixel 7, dev client + Metro), no solo en tests:

- Sesión activa: agregar ejercicios, steppers, confirmar serie, corregir, descanso con deadline de reloj.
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

Baseline actual en `feat/phase-7-contracts`: **30 suites / 154 tests**, UI gate limpio.
El UI gate (`scripts/lint-ui.mjs`) es duro a propósito: sin hex literals, sin geometría
numérica cruda, sin SQLite en la capa UI, y todo `Pressable` con rol, label en español y testID.

## En vuelo / próximo

1. **Cerrar sesiones abandonadas** — evidencia: una sesión activa de 96 h y entradas de 23 h, 22 h y 74 h en el historial. Política pendiente de decisión del dueño.
2. **Maestro E2E** — flujo completo automatizado en emulador, criterio de terminado de Fase 5.
3. **PRs encadenados** del stack phase-5 → 6 → 7. Requieren aprobación explícita del dueño y van por la skill `goat-pr`, con título y descripción en español.
4. **Follow-ups chicos** (de `pi`): el upsert de rutinas debería conservar `created_at` en la base, no en la pantalla.

## Decisiones abiertas

- Umbral y comportamiento del cierre automático de sesiones.
- Toggle de calentamiento en el `ValueSheet` (columna y filtro ya existen; falta el control).
- Aviso inline cuando falla el guardado de una serie (hoy el fallo se traga en silencio).

## Cómo se trabaja

- Tres worktrees con superficies disjuntas: `opencode` (integración, `app/**`, `odd/**`, contratos), `pi` (`src/data/**`, `src/domain/**`, `drizzle/**`), `antigravity` (`design/**`, `src/ui/**`, `src/features/**`).
- Contratos se congelan en `main` y los tres arrancan del mismo SHA antes de paralelizar.
- Cada agente commitea en su rama y no pushea; la integración y los PRs los hace `opencode` con aprobación humana.
