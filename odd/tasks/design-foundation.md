# Design Foundation

**Objective:** establish Goat's visual identity and token layer before any app
code exists, so screens are assembled from a decided system instead of invented
values.

**Why:** the project starts from zero. Writing UI first would bake in ad-hoc
colors and spacing that later require a full restyle.

**Scope:** brand direction, logo mark, color and type tokens, core UI component
specification, base folder skeleton (`app/`, `src/`), `src/ui/theme.ts`, and the
runtime skill that enforces them. No application logic, no Expo scaffold yet.

## Constraints

- Dark interface with a single neon accent (user decision).
- Must be legible in a gym: one hand, glare, sweat, 20+ sets per session.
- Zero cost: no paid fonts, no paid assets.
- Android-first for testing; iPhone validated through Expo Go.

## Tasks

- [x] T1 — Folder base: `design/brand`, `design/tokens`, `design/components`, `odd/tasks`.
- [x] T2 — Visual direction decided: dark energy with neon accent, with the
      accent-restriction rule derived from its legibility weakness.
- [x] T3 — Explore logo concepts across two rounds (8 marks rendered and
      compared at 24/48/300/512px; rejected marks archived in
      `design/brand/explorations/`).
- [x] T4 — Select final horn-spiral mark (`design/brand/logo-mark.svg`) and
      horizontal lockup with Barlow Condensed Black (`design/brand/logo-lockup.svg`).
- [x] T5 — Write `design/tokens/tokens.ts` with color, type, spacing, radius,
      size, and motion scales.
- [x] T6 — Write `design/brand/brand.md` with palette rationale, typography
      rules, logo usage, and voice.
- [x] T7 — Create the `goat-design` runtime skill so future UI work loads the
      contract automatically.
- [x] T8 — Write `design/components/components.md` specifying the 6 core UI
      primitives (`Button`, `Card`, `Stepper`, `SetRow`, `RestTimer`, `PRBadge`)
      referencing exact token names from `design/tokens/tokens.ts`.
- [x] T9 — Create the base project folder skeleton (`app/(tabs)`, `app/workout`,
      `app/exercise`, `src/features/*`, `src/domain`, `src/data/repositories`,
      `src/ui/components`) and `src/ui/theme.ts` re-exporting all tokens from
      `design/tokens/tokens.ts`.
- [x] T10 — Align `PLAN.md` with Phase 0 completion (Design Foundation & base
      structure), shift the Expo scaffold to Phase 1 (adjusting Phases 1–6),
      and record Android as primary build/test target, iPhone via Expo Go for
      daily validation, and `npm`/`npx` on Node 26.

## Route

Direct inline. No delegation: the work is a handful of small files whose content
depends on visual judgment verified by rendering, not on codebase mapping.

## Evidence

- Commits on `feat/design-foundation`: `f8a4a16`, `01a1d84`, and final brand lockup commit.
- Component specification in `design/components/components.md` and UI theme entry point in `src/ui/theme.ts`.

## Verification

- [x] Each logo concept rendered to PNG and visually inspected at 300px, 48px
      and 24px. Rejected concepts kept in `design/brand/explorations/`.
- [x] Palette rendered to verify surface/elevation separation on real pixels.
- [x] Core 6 UI primitives specified against `design/tokens/tokens.ts` in `design/components/components.md`.
- [x] Base repository folder skeleton (`app/`, `src/`) and `src/ui/theme.ts` created.
- [x] `PLAN.md` updated with Phase 0 Design Foundation completion and Phase 1–6 numbering.
- [ ] Contrast ratios measured programmatically (pending: token test in Phase 1).
- [ ] Tokens consumed by a real screen (pending: Phase 1 Expo scaffold).

## Next

Phase 1: Scaffold the Expo SDK 58 + TypeScript + Biome + Expo Router + Drizzle
SQLite baseline consuming `src/ui/theme.ts` (`design/tokens/tokens.ts`) and
`design/brand/logo-mark.svg`.
