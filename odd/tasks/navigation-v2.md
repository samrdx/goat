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

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S1-S4 | coordinator subagent (`goat-opencode`, branch `design/navigation-v2`) | 2-3 HTML directions under `design/navigation-v2/` following the gentle-design skill | — |
| T2 | — | owner | Choose a direction (comments allowed) | — |
| T3 | — | agy + pi + opencode | Build: tabs and routes (opencode), Explorar and Hoy layout (agy), Medidas data for body weight and photos (pi), after the choice | — |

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
