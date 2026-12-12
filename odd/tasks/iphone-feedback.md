# iPhone feedback after navigation v2: streak still "Fui", fire icons, records, Medidas button

Feedback from the owner testing the PWA on the iPhone after #41
(`d7aa670`). UI work by `agy` (branch `fix/iphone-feedback` in `goat-agy`);
data work by `pi` if the streak bug turns out to be in `src/data/**`.
Written by the coordinator on 2026-12-11.

## Specs

- S1 — User report (verbatim): "aca hay varias imagenes donde pude ver que al
  terminar una sesion sigue si ncambiarse a completado el dia". Screenshot (Hoy
  on the iPhone PWA, 23:09): the streak shows "1 día esta semana" with Friday
  as «Fui»; Recientes lists «Sesión del 11-dic · 3 series · 480 kg», «Sesión del
  11-dic · 4 series · 640 kg», «Hola · 3 series · 480 kg»; Historial shows
  them with «3 ejercicios». The day must show «Completa» when a session started
  from a routine has a logged set on every routine exercise. Reproduce on the
  web build first (L2); fix the cause with a test that fails before the fix.
- S2 — User request (verbatim): "me gustaria que cambiaramos los iconos por
  fuego como el del emoji de fuego pero en concordancia con la app". The
  streak day icons become flames drawn as vector shapes (no emoji glyph), in
  Goat's tokens: «Completa» a filled flame in the accent; «Fui» an outlined
  flame in the accent; «No fui» a muted outlined flame or ring in `inkMuted`;
  «todavía no» the current small dot. The legend uses the same icons. No
  animation. Accessibility labels per day stay as they are.
- S3 — User request (verbatim): "en historial me gustaria que en la parte de
  records podramos entrar a lo que es el ejercicio en si y que no solo sea el
  nombre y los kg." Each row of Historial's «Récords» opens that exercise's
  detail screen (the existing exercise detail route with its history), with
  button role, Spanish label (for example «Ver Press banca, récord 20 kg»),
  kebab-case testID and a 56 dp target.
- S4 — User report (verbatim): "en medidas se rompe el botpṕ". Screenshot
  (iPhone, Safari PWA): in «Peso corporal» the «Registrar hoy» button overflows
  the card's right edge and is cut («Registrar»). The input and the button
  must fit inside the card at 320–480 dp on web and native (the button keeps
  its full label and a 56 dp height).
- S5 — Proof: `npm run verify` green; tests for S1 (RED first), S2 (each
  state renders its icon and the legend), S3 (pressing a record navigates to
  the exercise), S4 (layout constraint, for example the row wraps or the input
  flexes with `minWidth: 0`); a web check of S1 and S4 in Chromium at 390 dp
  width against the built `dist/` served under `/goat/` on loopback.

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S1, S5 | coordinator worker (repro) + owner of the cause | Reproduce on the web build, find the cause, fix test-first | not reproduced (L3) |
| T2 | S2, S3, S4, S5 | agy (`goat-agy`, branch `fix/iphone-feedback`) | Fire icons, records open the exercise, Medidas row fits | `7ce53a5` |

## Log

- L1 — 2026-12-11, owner's report with three iPhone screenshots: see S1-S4.
- L2 — 2026-12-11, coordinator: on the Android emulator (native) and in the
  Jest end-to-end flow tests the completed day works for a saved routine, a
  catalogue day and «Repetir último». The iPhone runs the web build
  (wa-sqlite over OPFS). Sessions recorded before a build had the matching fix
  keep `routine_id` NULL (applied on a build before #36, or repeated before
  #38), which shows «Fui» for that day. The web path has not been exercised
  end to end yet.
- L3 — 2026-12-11, coordinator: S1 did not reproduce on the web build of
  `d7aa670` served under `/goat/` in Chromium at 390×844 (fresh context per
  path, 0 console or page errors): a saved routine from the tray, a catalogue
  day from Explorar and «Repetir último» all ended as «<Día>, fuiste y
  completaste la rutina», survived two reloads, and the exported backups
  carry the `routineId`. The owner's Friday sessions most likely kept
  `routine_id` NULL because they were created on an earlier build (before #36
  for apply, before #38 for «Repetir último») or started empty with
  exercises added by hand; those stay «Fui». No code change for S1. S4
  reproduced (the input's intrinsic width with `min-width: auto` pushed the
  button 40-200 px past the card at 480-320 px) and is fixed in T2.
- L4 — 2026-12-11, coordinator: T2 by an agy subagent, committed as
  `7ce53a5`: `FlameIcon` (SVG, tokens) for completed (filled accent),
  attended (outlined accent) and missed (outlined `inkMuted`), upcoming keeps
  the dot, legend uses the flames; Récords rows open `/exercise/<id>` with
  «Ver <ejercicio>, récord <valor>»; Medidas input `minWidth: 0` and the
  button in a `flexShrink: 0` slot (placeholder shortened to «82,4» so it fits
  at 320 px). Checked in Chromium at 320/390/480: button inside the card,
  56 px tall, no horizontal scroll. RED observed for each rule.
  `npm run verify` 67 suites / 582 tests (after refreshing the stale
  gitignored `.expo/types/router.d.ts`).
