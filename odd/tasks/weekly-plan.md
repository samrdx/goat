# Weekly plan L–V with targets, supersets, alternatives and timed intervals

The owner's Monday–Friday plan becomes a program in Goat, with Hoy proposing
the day's routine, prepared target sets, supersets, alternatives and an
interval timer for HIIT, treadmill and planks. Data first by `pi` (branch
`feat/weekly-plan` in `goat-pi`), then UI by `agy`, routes and E2E by
`opencode`. Written by the coordinator on 2026-12-12.

## Specs

- S1 — User request (verbatim): "me gustaria implementar estas rutinas a
  nuestra app, quiero también que los ejercicios se pueda agregar tiempo de
  hiit o en caminadora asi podemos medir este tiempo. despues de armar el plan
  para integrar esto dime que nos queda por terminar, como las fotos de
  progreso."
- S2 — The plan (verbatim from the owner, kept as the program content):
  - Lunes — Torso A (Énfasis Empuje y Espalda): Press de banca plano (barra o
    mancuernas) 4 x 6-8; Dominadas (o jalón al pecho) 4 x 8-10; Press militar
    con mancuernas 3 x 8-10; Remo con barra o en polea baja 3 x 10-12; Curl
    de bíceps con barra superserie con Fondos en paralelas (o extensión en
    polea) 3 x 10-12 c/u. Finisher HIIT (8 min): 4 rondas de: 40 seg
    Kettlebell Swings + 20 seg descanso + 40 seg Mountain Climbers
    (escaladores) + 20 seg descanso.
  - Martes — Pierna A (Énfasis Cuádriceps): Sentadilla libre (o prensa de
    piernas) 4 x 6-8; Peso muerto rumano (mancuernas o barra) 3 x 8-10;
    Zancadas (Lunges) caminando 3 x 10 por pierna; Extensión de cuádriceps en
    máquina 3 x 12-15; Elevación de talones (gemelos) de pie 4 x 12-15. Core:
    Plancha abdominal con peso (o RKC Plank) 3 x 45 seg; Elevación de piernas
    colgado (o en silla romana) 3 x 12-15.
  - Miércoles — HIIT Metabólico + Hombro Lateral y Brazos (Día sin carga
    axial pesada para recuperar el sistema nervioso): Elevaciones laterales
    con mancuernas 4 x 12-15; Face pulls en polea (salud de hombro) 3 x 15;
    Curl martillo con mancuernas superserie con Press francés 3 x 12 c/u.
    Circuito Bootcamp (15-18 min): 4 rondas (45 seg trabajo / 15 seg
    descanso): 1. Burpees (sin impacto excesivo si hay fatiga) 2. Battle Ropes
    (cuerdas) o Jumping Jacks 3. Kettlebell Goblet Squats (peso
    ligero/moderado) 4. Push-ups (flexiones).
  - Jueves — Torso B (Énfasis Tracción y Hipertrofia): Remo con mancuerna a
    una mano (o remo T) 4 x 8-10; Press inclinado con mancuernas 4 x 8-10;
    Jalón al pecho agarre neutro/estrecho 3 x 10-12; Aperturas en polea o
    máquina (Peck Deck) 3 x 12-15; Curl inclinado con mancuernas superserie
    con Patada de tríceps en polea 3 x 12 c/u. Core: Rueda abdominal (o
    rollouts con barra) 3 x 10-12; Crunch en polea alta 3 x 15.
  - Viernes — Pierna B (Énfasis Cadena Posterior): Peso muerto convencional
    (o con barra hexagonal) 4 x 5-6; Sentadilla búlgara (o Goblet Squat
    pesado) 3 x 8-10 por pierna; Curl femoral tumbado o sentado 4 x 10-12; Hip
    Thrust (empuje de cadera) 3 x 10-12; Gemelos sentado 4 x 15. Finisher en
    Caminadora (10 min): Sprints en inclinación: Inclinación 8-10%, 30 seg a
    ritmo fuerte (sin llegar al descontrol) + 30 seg caminando suave (10
    rondas).
- S3 — Owner decisions (verbatim, chosen options):
  - "Programa propio + plan semanal (Recomendado)": "Un programa «Mi plan
    L–V» con sus 5 días, y Hoy te propone la rutina del día según el día de
    la semana (lunes → Torso A…). Podés cambiarla igual." Preview: "Hoy ·
    Lunes / Toca: Torso A (Empuje y Espalda) / [Empezar Torso A] / Bandeja
    Arrancá → también Repetir último, Rutina guardada…".
  - "Guardarlos y que «Completa» exija todas las series": "Igual que arriba,
    pero el día sólo queda completo si hacés todas las series objetivo." (the
    prepared rows: "Al empezar Torso A ya aparecen 4 filas en Press de banca
    con el objetivo «6–8 reps»; registrás el peso y las reps reales.")
  - "Temporizador de intervalos en la app (Recomendado)": "Configurás rondas
    y trabajo/descanso (ej. 4 × 40 s / 20 s); la app cuenta con vibración y
    aviso, y al terminar guarda la duración total y las rondas. Sirve también
    para la plancha (45 s)." Preview: "FINISHER HIIT / Ronda 2/4 · TRABAJO /
    00:27 / Kettlebell Swings → sigue Mountain Climbers / [Pausa] [Saltar]".
  - "Superserie agrupada + alternativa elegible (Recomendado)": "Los dos
    ejercicios de la superserie aparecen unidos y se alternan; en las
    alternativas elegís cuál hiciste y cuenta igual para «Completa»."
- S4 — Data model (pi): a routine exercise carries its target (sets count,
  reps range or seconds per set, "por pierna" flag), an optional superset
  group and optional alternative exercise names; a routine can carry timed
  blocks (rounds, ordered work intervals with exercise and seconds, rest
  seconds); a logged set can be a timed set (duration in seconds, optional
  rounds) without weight or reps, and history/PRs/volume ignore it cleanly; a
  weekly plan maps weekday → routine id. All changes are additive or a safe
  table rebuild with tests on a database created by `main`; backup v4 keeps
  importing v1–v3.
- S5 — Catalogue (pi): every exercise of S2 exists by exact name or explicit
  alias (missing ones appended at the end of the seed, which reaches existing
  databases on start); timed exercises are marked as such; photos mapped
  where free-exercise-db has them.
- S6 — «Completa» (pi + agy): a day is completed when a session started from
  a routine has every target set logged for every routine exercise (an
  alternative counts for its exercise, a superset counts per exercise), and
  every timed block of the routine was finished with the timer.
- S7 — UI (agy): Hoy shows «Toca: <rutina del día>» with a start button for
  the weekday's routine (changeable); starting a routine prepares the target
  rows with their target shown («6–8 reps», «45 s»); supersets are grouped;
  alternatives are chosen in place; an interval timer screen runs rounds of
  work/rest with haptics and a sound/notification, pause and skip, and saves
  the duration and rounds as timed sets. Respect `AGENTS.md` §7 (the set row
  is full; targets go in the exercise header or a second line).
- S8 — Proof: tests first for every rule; migration and backup tests on a
  database created by `main`; flow tests for a full Monday (strength +
  superset + alternative + HIIT finisher) reaching «Completa» and for a
  partial day staying «Fui»; Maestro flow; `npm run verify` green; captures.

- S9 — User request (verbatim): "Me gustó el contador de series que agregaste
  más las seis ocho repeticiones. Pero me gustaría que esto lo pudiera
  configurar el usuario antes de realizar el entrenamiento o durante el
  entrenamiento. o antes de empezarlo porque porque así el usuario podría
  gestionar si quiere de ocho a doce repeticiones de seis a ocho repeticiones
  y en el tema de las series lo mismo que el usuario puede elegir si quiere 3
  series 4 series 5 series esto sería lo ideal y que cuando tú marques también
  el check de las repeticiones realizadas o de las series realizadas, también
  las puedas desmarcar." And (verbatim): "mejoremos ademas visualmente esta
  sección de aca", with a screenshot of the exercise header: «PRESS BANCA /
  6–8 reps 5/4 series / ✎ i / Ant: 20 kg × 8».
- S10 — Owner decisions (verbatim, chosen options):
  - During the workout: "Preguntar al terminar si lo guardo en el plan
    (Recomendado)": "El cambio vale para esta sesión (y «Completa» se mide
    contra lo que elegiste); al terminar, un aviso: «¿Guardar los cambios en
    Torso A para la próxima?»". Preview: "Terminar entrenamiento / Cambiaste
    objetivos: / · Press banca: 3 × 8–12 / [Guardar en Torso A]  [Sólo hoy]".
  - Before starting: "Se vuelve tu copia editable al activarlo
    (Recomendado)": "Al «Usar como plan semanal» se guarda como tus rutinas;
    en Explorar tocás un ejercicio y cambiás series (1–8) y reps
    (mínimo–máximo) o segundos."
  - Unchecking: "Vuelve a pendiente con los mismos valores (Recomendado)":
    "La serie deja de contar (y se recalculan récords y racha), pero la fila
    conserva el peso y las reps para volver a marcarla de un toque."
- S11 — Data (pi): a session can carry target overrides per exercise (sets,
  reps range or seconds) that win over the routine's targets for that session
  only, persisted additively and included in the backup (v5 if needed, older
  versions still import, validated before deleting); the «Completa» rule uses
  the session's effective targets. Unchecking deletes the logged set through
  the existing `deleteSet` and personal records are recomputed (no stale PR
  from a removed set).
- S12 — UI (agy): an exercise's target is editable from its header during
  the workout (sets 1–8, reps min–max, or seconds) and the counter follows
  («3/3 series»); a logged set can be unchecked and returns to pending with
  its values; on finish, if targets changed, ask «Guardar en <rutina>» or
  «Sólo hoy»; activating «Mi plan L–V» as the weekly plan copies its five days
  into the lifter's saved routines and points the plan at the copies (editable
  in Explorar: tap an exercise to change sets and reps or seconds). Redesign
  the exercise header so name, target, progress, last-time reference and the
  edit/info actions read clearly (no «5/4» overflow look: extra sets beyond the
  target show as done, for example «4/4 · +1»), within `AGENTS.md` §7 and the
  goat-design rules, with captures.

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S4, S8 | pi (`goat-pi`, Risk: item 1, own commit) | Targets, supersets, alternatives, timed blocks and timed sets, weekly plan; migrations + backup v4; tests first | `0e8cafc` |
| T2 | S5, S8 | pi | Catalogue additions and aliases for every S2 exercise; timed kind | `807600f` |
| T3 | S6, S8 | pi | «Completa» rule with targets, alternatives and timed blocks | `6fa3be2` |
| T4 | S2, S7, S8 | agy | «Mi plan L–V» content, Hoy «Toca: …», prepared target rows, supersets, alternatives | `7594861` |
| T5 | S3, S7, S8 | agy | Interval timer (rounds, haptics, notification) saving timed sets | `7594861` |
| T6 | S8 | opencode | Routes if needed, Maestro flow for a full Monday | — |
| T7 | S8 | coordinator | Verifier + native review for T1, integration, PR chain | — |
| T8 | S11 | pi (Risk: item 1, own commit) | Session target overrides, «Completa» with effective targets, PRs recomputed when a set is deleted; tests first | `ac501a1` |
| T9 | S12 | agy | Edit targets during the workout, uncheck sets, save-to-routine prompt, editable copy of «Mi plan L–V», exercise header redesign; tests first, captures | `dd4efea` |

## Log

- L1 — 2026-12-12, user request and plan: see S1-S2.
- L2 — 2026-12-12, user decisions: see S3.
- L3 — 2026-12-12, coordinator exploration (main `d7aa670`): 60 seed
  exercises with no kind; about 20 exercises of S2 missing or under another
  name (Kettlebell Swings, Mountain Climbers, Burpees, Battle Ropes, Jumping
  Jacks, Push-ups, treadmill, variants like "Press militar con mancuernas",
  "Face pulls", "Crunch en polea alta"); new seed rows reach existing
  databases on start if appended at the end (ids `seed_NNN` by index).
  `sets.weight_kg` and `sets.reps` are NOT NULL, so timed sets need a table
  rebuild or a separate table. Routines store only `exerciseNames`;
  `applyRoutineToActiveSession` creates no sets; the workout draft is
  `20 kg × 8`. No interval timer exists (the rest timer's deadline logic can
  be reused). No weekday routine exists. Backup is v3.
- L4 — 2026-12-12, coordinator: T1 by a pi subagent, committed as `0e8cafc`.
  Design: `saved_routines` gains nullable JSON `targets` and
  `timed_blocks` (old rows read as no program); timed work lives in a new
  `timed_sets` table (`sets` untouched, so PRs and volume never see it;
  `SessionExercise.timedSets` hydrated; a session with only timed work
  counts as logged work for history and abandonment); `weekly_plan`
  (weekday → routine id) with `routineIdForDate`; backup v4 validates every
  new row before deleting. RED 48 failures in 8 new suites, then GREEN;
  migration tested on main's literal schema run twice. `npm run verify` 73
  suites / 658 tests. Mechanical `timedSets: []` edits in UI test fixtures.
  Open for T3: the streak still looks only at `sets`.
- L5 — 2026-12-12, coordinator: the independent verifier could not prepare
  its sandbox for a linked worktree and verified nothing (reported as
  unavailable). The coordinator ran the focused suites itself with
  `TZ=America/Santiago`: migrations, backup, timed sets, routine targets,
  weekly plan (data and domain) and session history, 9 suites / 115 tests
  green. Native review `review-c9ef7a80c6a236bf` (risk, resilience,
  reliability) approved with two advisories, taken into the next pi task:
  R3-timed-set-number-count (`logTimedSet` numbers by count + 1, so after
  removing a non-last set a number repeats; no unique index) and
  R3-abandoned-merge-untested (mixed strength + timed session where the
  strength set is newer is not tested).
- L6 — 2026-12-12, coordinator: pi subagent, committed by the coordinator.
  Review advisories fixed in `00c5da8` (timed sets numbered max+1, RED
  first; mixed abandoned-session coverage). T2 `807600f`: 17 seed rows
  appended (`seed_061`-`seed_077`; 8 timed: Kettlebell swing, Mountain
  climbers, Burpees, Battle ropes, Jumping jacks, Caminadora, Plancha con
  peso, Plancha RKC), additive `exercises.kind` default `strength`,
  `PLAN_EXERCISE_ALIASES` from the plan wording to catalogue names (tested),
  backup validates `kind`; existing rows untouched (tested on a main
  database); kettlebell and battle ropes use equipment `other`; the old
  «Plancha» stays strength and the treadmill uses `quads`. T3 `6fa3be2`:
  with targets, each target needs its working sets (warm-ups excluded; an
  alternative fills its target; superset members count separately); timed
  targets count timed sets without a block; a timed block is finished by a
  timed set with its block name and rounds ≥ block rounds or duration ≥
  rounds × (work + rest per interval) (480 s for Monday's HIIT); routines
  without targets keep one set per exercise; timed-only days are attended.
  `npm run verify` 75 suites / 688 tests (subagent).
- L7 — 2026-12-12, coordinator: native review `review-248ab4e26dc3fcd5`
  (risk, reliability) of `00c5da8`..`6fa3be2` approved with one advisory,
  R3-seed-custom-name-collision-untested: a custom exercise the lifter
  already created with a new seed name (e.g. «Caminadora») stays `strength`
  because the seed skips existing names. Follow-up: the UI may offer the timer
  for routine timed targets regardless of the exercise kind, or a migration
  could mark those names timed.
- L8 — 2026-12-12, coordinator: T4 and T5 by an agy subagent (relaunched
  after a Gentle Shell restart interrupted the first attempt with no work),
  committed as `7594861`. Decisions: the target shows on the exercise header's
  second line («6–8 reps · 0/4 series»), remaining target rows render as
  disabled pending `SetRow`s; supersets in a «Superserie» container where
  the member with fewer logged sets has the turn; «Alternativas ›» opens a
  sheet that swaps the exercise in place while it has no logged sets; timed
  blocks show as a card at the end (their exercises hidden, the timed set
  stored on the first); full-screen interval timer with pause/resume, skip,
  haptics per phase, end notification (visible alert on web), and an early
  close asking Seguir / Guardar parcial / Descartar; timed targets offer the
  timer regardless of exercise kind; «Usar como plan semanal» replaces the
  whole week (Saturday and Sunday cleared); Hoy shows «Toca: <rutina>» with
  «Empezar <rutina>». S8 flows (full Monday «Completa», one missing target set
  «Fui») pass through the real screens. `npm run verify` 87 suites / 797
  tests (subagent). Gaps: a timed-kind exercise added by hand (not a routine
  target) still uses weight × reps; «Battle ropes o Jumping jacks» kept as
  Battle ropes (intervals have no alternatives).
- L9 — 2026-12-14, owner tested T4-T5 on the emulator (plan active, «Toca:
  Torso A», «6–8 reps · 0/4 series») and asked for configurable targets,
  unchecking sets and a better exercise header: see S9-S12.
- L10 — 2026-12-14, coordinator: T8 by a pi subagent (relaunched once after a
  provider rate limit stopped the first attempt with no edits), committed as
  `ac501a1`: nullable JSON `sessions.target_overrides`,
  `setTargetOverride(sessionId, name, target | null)` (validated, unknown
  session rejects), `WorkoutSession.targetOverrides`, `effectiveTargets`
  used by the streak, backup v5 validating overrides before deleting. Bug
  found and fixed: `deleteSet` on a finished session's set cascade-deleted its
  PR with no fallback; it now rebuilds that exercise's PRs in the same
  transaction. RED 47 failures in 5 suites plus the PR fallback, then GREEN;
  `npm run verify` 89 suites / 848 tests.
- L11 — 2026-12-14, coordinator: T9 by an agy subagent, committed as
  `dd4efea`: target sheet from the exercise header (sets 1–8, reps min–max,
  seconds in steps of 5; clears the override when back to the original);
  unchecking deletes the set and keeps its values on the pending row; finish
  prompt «Cambiaste objetivos: …» with «Volver a registrar», «Sólo hoy»,
  «Guardar en <rutina>» for saved routines only; «Usar como plan semanal»
  copies the five days as `<id>-mia` saved routines (kept on re-activation)
  and Explorar's «Mis rutinas» edits their targets; header in three rows
  (name; «6–8 reps · Cambiar» + progress pill «3/4 series», «4/4 · +1», ✓
  when met; «Ant: …» with ✎ i ×, all 56 dp); bodyweight exercises start at
  0 kg labelled «Peso corporal». The coordinator fixed `logSet` numbering
  (max+1, RED observed) in `178404d`. Verify 92 suites / 887 tests. Device
  captures pending.
