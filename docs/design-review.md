# Design review — the anti-slop gate

A screen nobody looked at is the most expensive defect in this app. It passes
every test, ships, and then fails in a gym basement with one hand free and sweat
on the glass. This document is the gate that catches it.

It has two halves. The first half needs nobody. The second half needs eyes.

## Half 1 — the deterministic gate

```bash
npm run lint:ui
```

It runs inside `npm run verify`. Four rules, each one a thing that rots a design
system silently:

| Rule | Fails when | Why |
| --- | --- | --- |
| **R1** | A hex colour appears outside `design/tokens/tokens.ts` | A colour that is not a token cannot be re-contrasted, re-themed, or audited. One literal is one silent diverging palette. |
| **R2** | `expo-sqlite` or `drizzle-orm` is imported under `src/ui`, `src/features` or `app` | The whole architecture rests on the UI not knowing SQLite exists. Today it is 0 violations; keep it there. |
| **R3** | A style declaration uses a raw number for geometry (`borderWidth: 1`, `paddingTop: 8`, `height: 40`) | Raw geometry drifts from the 4pt grid and from `size.touchMin`. `0` is allowed. |
| **R4** | A `<Pressable>` lacks `accessibilityRole`, `accessibilityLabel` or `testID` | An unlabelled control is invisible to accessibility and untestable by RNTL. |

The gate starts clean. When it fails, fix the code — do not add an exception
without writing down why in this file.

## Half 2 — looking at it

### 1. Capture

`adb` must be installed (`android-platform-tools`) and an emulator running.
Android is the primary target, so its rendering is the one that counts.

```bash
npm run design:capture -- hoy
```

It takes the **current screen** at three widths (360, 411 and 480 dp), writes
them to `artifacts/design-review/<timestamp>/`, and resets the display when it
finishes or fails. `artifacts/` is gitignored: these are working files, not
evidence to commit.

Drive the app by hand between captures. The matrix below is the minimum; a
screen is not reviewed until every row you touched was captured.

| Screen | State that must be on screen |
| --- | --- |
| Hoy | one capture with an active session (resume banner), one without |
| Selector de ejercicio | mid-typing with results, and the empty result that offers "Crear ejercicio" |
| Sesión activa | one exercise with 2 completed sets, the draft row untouched, the rest timer running |
| Sesión activa | a set that just broke a record, so `PRBadge` is visible |
| `ValueSheet` | open over a completed set, warmup switch off, one stepper mid-change |
| Historial | at least 5 sessions, one expanded |
| Detalle de ejercicio | a `max_weight` PR plus a recent-session chip row |
| Ajustes | catalogue loaded, default rest at a non-90 value |
| Programa / explorador | one program expanded, its source line visible |

If a screen cannot be reached, that is a finding, not a capture problem: it is a
dead end, and `docs/ux-flow-rules.md` forbids it.

### 2. Judge

Judge only the pictures. If a problem is visible in the screenshot it is real,
whatever the code says. Read the three widths of one screen together; a layout
that only works at 411dp is broken.

Score each screen against the twelve checks. Every one is a **FAIL** on its own.

| # | Check | What a FAIL looks like |
| --- | --- | --- |
| 1 | **Two taps to log a set** | The confirm checkbox is not on the row, the draft needs a sheet first, or the row moved |
| 2 | **No typing to correct** | A `TextInput` opens for a weight or a rep |
| 3 | **56dp targets** | Any tappable control measures under 56×56, including the row actions and the picker chips |
| 4 | **Numbers do not jitter** | A weight, rep, timer or volume changes width as it ticks, or is set in a proportional face |
| 5 | **Accent is not body text** | `#C6FF00` used for a label, a value or a large fill. It belongs to the primary CTA, the active tab, focus and the PR moment |
| 6 | **One ground, one ink, one accent** | A surface that is not `bg`/`surface`/`surfaceRaised`, or a colour outside the palette |
| 7 | **No dead end** | A screen whose back control is gone, or whose only exit discards the session |
| 8 | **No blocking spinner** | Anything that shows a loading state where local SQLite could have answered instantly |
| 9 | **Contrast holds** | Secondary text below 4.5:1 on its surface, or dark text on a dark surface |
| 10 | **The screen says what it is** | No title, or the primary action is unlabelled or ambiguous out of context |
| 11 | **Empty states have a way out** | An empty list with no action, or one whose action does the wrong thing |
| 12 | **Nothing lies** | A placeholder, a fake count, an invented PR, a `—` where a value should be |

### 3. Fix and look again

Write the FAILs down before touching code: screen, check number, what you saw.
Fix the **three** with the worst consequence for a real lifter, not the three
that are easiest. Capture again. Three rounds maximum.

Stop when a round adds no new FAIL. Do not stop because the gate is green —
the gate only proves nothing banned was measured.

### 4. Report

For a UI change, report: the screens captured, the FAILs found with their check
numbers, what you fixed, what you deliberately left and why, and the round
number at which the list stopped growing.

A change is not done because `npm run verify` passes. It is done because the
screens were looked at.

## Non-goals

- This does not replace RNTL tests. Behaviour is proven by tests; this proves it
  also looks usable.
- This does not judge copy beyond "the screen says what it is".
- This does not replace a real session on a real phone. `PLAN.md` §8 is explicit:
  Fase 3 is not done until a full workout happens in the gym without the laptop.

## Why not a third-party skill

Evaluated `Leonxlnx/taste-skill` on 2026-10-30. It is an art-direction skill for
web pages: `<h1>`, CSS custom properties, `backdrop-filter`, and a gate that
opens a URL in Chrome at 1440/768/390. Six of its ten steps need a DOM. Its
house rules also contradict this project's tokens (it bans hairlines and the
9–16px radius that `design/tokens/tokens.ts` defines). Its one transferable idea
—capture, measure, fix, look again—is what this document implements natively,
with `adb` instead of Chrome and tokens instead of CSS variables. Do not install
it; borrow the loop, own the rules.
