# Navigation v2 — floating tab bar, five tabs, start button at the bottom

Redesign of Goat's navigation. Step 1 is design only: two or three directions
as HTML artboards for the owner to choose; building comes after the choice.
Design branch `design/navigation-v2` in `goat-opencode`. Written by the
coordinator on 2026-12-11.

## Specs

- S1 — User request (verbatim): "me gustaria que el empezar entrenamiento no
  se viera en el top si no en el bottom y que mejoremos la barra inferior
  donde quiero que se vea un poco mas estilo apple flotante y ademas de esto
  tener las vistas "Hoy" "Explorar" "Historial" "Medidas" "Mas"."
- S2 — User decisions (verbatim, chosen options):
  - Explorar: "Rutinas: programas del catálogo y mis rutinas (Recomendado)":
    "Lo que hoy está escondido en el panel «Rutinas» del entrenamiento pasa a
    ser una pestaña propia, desde donde también empezás una rutina."
  - Medidas: "Peso corporal" ("Un valor por día con su gráfico de
    evolución.") and "Fotos de progreso" ("Fotos guardadas en el teléfono,
    nunca en la nube.").
  - Más: "Ajustes + respaldo + galería de componentes (Recomendado)": "Todo
    lo que hoy está en Ajustes, reemplazando esa pestaña."
  - Process: "Primero 2–3 diseños para elegir (Recomendado)": "Armo maquetas
    en el canvas de diseño (tab bar flotante, CTA abajo, Hoy) y elegís una
    antes de que agy la construya."
- S3 — Each direction shows, at 390×844 (iPhone) in Goat's dark theme and
  tokens (`design/tokens/tokens.ts`, `.agents/skills/goat-design/SKILL.md`):
  Hoy with the week streak bar, "En curso" and "Recientes"; the "Empezar
  entrenamiento" button at the bottom, above or integrated with the tab bar,
  reachable with the thumb; a floating, rounded, translucent tab bar in the
  Apple style with the five tabs Hoy, Explorar, Historial, Medidas, Más
  (icon + label, active state in the accent); and one frame each of Explorar,
  Medidas (body weight chart + progress photos grid) and Más. Touch targets
  stay at 56 px or more; safe-area bottom inset respected.
- S4 — Directions differ in a real decision, for example: CTA as a wide
  floating button above the bar vs. a center action inside the bar vs. a
  bottom sheet handle; bar fully floating pill vs. edge-to-edge frosted.

- S5 — Chosen direction (verbatim): "me gusta la pildora flotante pero con
  esto que agregaste en el frosted-edge", with a screenshot of the C frame
  "Hoy · bandeja abierta": a sheet titled «Arrancá» listing «Repetir último»
  (last routine and how long ago), «Rutina guardada» (saved routine names) and
  «Explorar programas» («Elegí un reparto del catálogo»), each with a chevron,
  and a full-width lime «Empezar entrenamiento» button at its bottom, above
  the tab bar. So: direction A's floating glass pill tab bar (Hoy, Explorar,
  Historial, Medidas, Más; icon + label) plus, on Hoy, the wide lime
  «Empezar entrenamiento» button above the bar; tapping it opens the «Arrancá»
  tray of direction C. «Empezar entrenamiento» inside the tray starts an empty
  session; «Repetir último» repeats the last finished session (hidden when
  there is none); «Rutina guardada» lists saved routines to start one;
  «Explorar programas» goes to the Explorar tab.
- S6 — Tabs: Hoy (today screen without the top CTA), Explorar (the routines
  hub: catalogue programs and saved routines, starting a routine from there),
  Historial (unchanged), Medidas (body weight: record today's value, a chart of
  the evolution and the list; uses `repositories.bodyWeight`; progress photos
  come later and show an empty «Próximamente» block or nothing), Más (all of
  today's Ajustes: unit, rest, local base, exercises count, export/import
  backup, component gallery). Old routes keep working or redirect; no dead
  ends (`AGENTS.md` §7).
- S7 — Design rules: tokens only, targets >= 56 dp, bottom safe area, content
  never hidden behind the floating bar (bottom padding), works on Android,
  iOS and web (PWA). Active tab: icon in the accent; the small label follows
  the goat-design rule on lime for small text (resolve it as the skill says).
- S8 — Proof: tests for the tab bar (five tabs, labels, active state,
  accessibility role tab), the CTA opening the tray and each tray action, the
  Medidas screen (record, validation message, chart data, list), Más moving
  the settings, and navigation from «Explorar programas»; existing tests keep
  passing or move with their screens; `npm run verify` green; captures of
  Hoy (closed and open tray), Explorar, Medidas and Más at 360/411/480 dp.

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S1-S4 | coordinator subagent (`goat-opencode`, branch `design/navigation-v2`) | 2-3 HTML directions under `design/navigation-v2/` following the gentle-design skill | — |
| T2 | S5 | owner | Choose a direction (comments allowed) | done (L3) |
| T3 | S5-S8 | coordinator worker on `feat/navigation-v2` (`goat-opencode`, app/** and agy surfaces, authorized) | Build the chosen navigation: floating pill bar with five tabs, Hoy CTA + start tray, Explorar, Medidas (body weight), Más | `d52b389` |

## Log

- L1 — 2026-12-11, user request and decisions: see S1-S2.
- L2 — 2026-12-11, coordinator: T1 done by a design subagent in
  `design/navigation-v2/` (01-floating-pill, 02-center-action,
  03-frosted-edge, design.json): A floating glass pill with a wide lime CTA
  above it on Hoy only; B a raised circular lime action in the center of the
  bar on every tab (label «Empezar»); C an edge-to-edge bar with a handle tray
  above it holding the CTA on every tab (open state offers Repetir último,
  Rutina guardada, Explorar programas). All targets >= 56 px, no external
  resources. Not shown: an Historial frame, chart range selectors, «Repetir
  último» in A and B. The active tab label uses lime, against the goat-design
  rule of no lime on small text; to settle in the build.
- L3 — 2026-12-11, owner's choice: see S5. Built on top of the body weight
  data branch (`feat/body-weight`, merged into `feat/navigation-v2`).
- L4 — 2026-12-11, coordinator: T3 built by a coordinator subagent, committed
  as `d52b389`. RED observed for the tab bar, Medidas, Más/redirect, Explorar
  and the Hoy tray (8 moved Hoy tests failed first); `formatTimeAgo` and the
  tabs layout test were written together with the code. The active tab label
  stays in `ink` with the icon in lime (goat-design rule on small lime
  text). Native has a translucent fill instead of blur (no `expo-blur`
  dependency); web uses `backdropFilter`. «Rutina guardada» with no saved
  routines goes to Explorar. Medidas has no delete yet; photos show
  «Próximamente». The coordinator excluded `design/navigation-v2` from Biome
  (throwaway artboards), updated `.maestro/core-loop.yaml` for the tray and
  the tab testIDs in `docs/testing-strategy.md`. `npm run verify` 64 suites
  / 554 tests. Captures pending: they run on the integration build.
