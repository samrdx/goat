# Hoy — show how long each open session has been running

The "En curso" rows on Hoy show the name and the start time but not the
elapsed time. Owner: `agy` (terminal in `goat-agy`, branch
`feat/today-open-elapsed`, from `main` `dc96572`). Written by the coordinator
on 2026-12-08.

## Specs

- S1 — User request (verbatim): "Me gustaría que en la pantalla de hoy
  agregáramos para los ejercicios o rutinas que están en curso el nombre,
  cuando empezó. cuánto tiempo lleva en curso iniciada." Sessions have no
  routine field (`WorkoutSession` in `src/domain/types.ts`), so "ejercicios o
  rutinas en curso" means the open sessions listed under "En curso".
- S2 — User decisions (verbatim, chosen options):
  - Format: "«lleva 42 min», se actualiza cada minuto (Recomendado)", with the
    preview "Pecho y tríceps / Empezó 18:05 · lleva 42 min / 3 ejercicios · 9
    series" and the note "Pasa a «1 h 05 min» después de la hora."
  - Other day: "Con el día si no es hoy (Recomendado)": "«Empezó ayer 21:30 ·
    lleva 1 d 2 h» o «Empezó 5 dic 21:30 · lleva 3 d»."
  - No name: "«Entrenamiento» como título genérico (Recomendado)": "Título
    fijo y la hora sólo en la segunda línea, sin repetirla."
- S3 — Row layout in `src/features/today/open-session-row.tsx`, three lines:
  1. title: `session.name`, or `Entrenamiento` when the name is null;
  2. `Empezó <start> · lleva <elapsed>`;
  3. `<N> ejercicios · <N> series` (existing wording).
  Keep the existing testIDs (`<prefix>-open-session-<id>`,
  `<prefix>-open-session-time-<id>`, `<prefix>-open-session-menu-<id>`) and
  add `<prefix>-open-session-elapsed-<id>` on the line-2 text. All numeric
  text keeps `fontVariant: ['tabular-nums']`.
- S4 — Elapsed is `now - startedAt` (never `formatSessionDuration`, which
  stops at the last set). Exact strings: under 1 minute `lleva menos de 1
  min`; under 60 minutes `lleva N min`; under 24 hours `lleva H h MM min`
  with two-digit minutes (`lleva 1 h 05 min`); 24 hours or more `lleva D d H
  h` (`lleva 1 d 2 h`, `lleva 3 d 0 h`). A future `startedAt` (clock skew)
  shows `lleva menos de 1 min`.
- S5 — Start label, local time, `es-AR`, 24-hour clock: same calendar day
  `Empezó 18:05`; previous calendar day `Empezó ayer 21:30`; older `Empezó 5
  dic 21:30` (day and short month as `formatSessionDate` already renders).
- S6 — The elapsed text refreshes once per minute, aligned to the minute
  boundary, with a timer owned by the row (or a small hook in
  `src/features/today/`) that is cleared on unmount; the whole Hoy screen does
  not re-render every second.
- S7 — Accessibility label of the row (Spanish), for example: `Entrenamiento
  en curso Pecho y tríceps, empezó 18:05, lleva 42 minutos, 3 ejercicios, 9
  series`; without a name: `Entrenamiento en curso, empezó 18:05, …`. Spell
  units out in the label (`minutos`, `horas`, `días`).
- S8 — `OpenSessionRow` is also rendered by Historial
  (`src/features/history/history-screen.tsx`). One component, one look:
  Historial's open rows get the same three lines. Update its tests and say so
  in the report.
- S9 — Proof: pure formatters tested with fixed `now` values covering every
  S4/S5 boundary (59 s, 1 min, 59 min, 60 min, 23 h 59 min, 24 h, yesterday,
  older, future start); a row test with `jest.useFakeTimers()` +
  `jest.setSystemTime` proving the text goes from `lleva 41 min` to `lleva 42
  min` after advancing 60 s and that the timer is cleared on unmount;
  `npm run verify` green at or above 51 suites / 384 tests;
  `npm run design:capture -- hoy` at 360/411/480 dp with an open session,
  judged against `docs/design-review.md`, and the row's line 2 must not wrap
  or clip at 360 dp next to the 56 dp menu button.

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S4, S5, S9 | agy (terminal `agy`, `goat-agy`) | Pure formatters (for example `formatElapsedSince(startedAt, nowMs)` and `formatStartedLabel(startedAt, nowMs)`) next to `src/features/history/session-format.ts`, test-first | `f0099c1` |
| T2 | S3, S6, S7, S8, S9 | agy | Row with three lines, minute ticker, accessibility label; update Hoy and Historial tests | `a1bb366` |
| T3 | S9 | agy + human | Design capture at three widths, fix the worst issues; the human looks at it on the emulator or the iPhone | captures ok (0 FAILs, pending human review) |

Allowed surface for this task: the `agy` surface of `AGENTS.md` §2 plus
`__tests__/app/today-screen.test.tsx`, which asserts the current row text and
must follow the new layout. No changes to `src/domain/**`, `src/data/**` or
`app/**`.

Rules: read `AGENTS.md`, `.agents/skills/goat-design/SKILL.md` and this file
up to `## Log`; one Conventional Commit per task in English with its tests;
fill the Commit column; do not push or open a PR; report which `S#` each
commit covers.

## Log

- L1 — 2026-12-08, user request (verbatim): "Me gustaría que en la pantalla de
  hoy agregáramos para los ejercicios o rutinas que están en curso el nombre,
  cuando empezó. cuánto tiempo lleva en curso iniciada."
- L2 — 2026-12-08, coordinator exploration: Hoy is `TodayScreen`
  (`src/features/today/today-screen.tsx`); each open session is an
  `OpenSessionRow` whose title is `session.name ?? 'Empezó HH:mm'` and whose
  meta is the start time plus exercise and set counts. `startedAt` is an ISO
  UTC string. No shared clock hook exists; `workout-screen.tsx:74-78` has an
  inline `setInterval`, and `__tests__/features/workout-screen.test.tsx` shows
  the fake-timer pattern.
- L3 — 2026-12-08, user decisions: see S2.
