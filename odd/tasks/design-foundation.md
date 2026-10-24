# Design Foundation

**Objective:** establish Goat's visual identity and token layer before any app
code exists, so screens are assembled from a decided system instead of invented
values.

**Why:** the project starts from zero. Writing UI first would bake in ad-hoc
colors and spacing that later require a full restyle.

**Scope:** brand direction, logo mark, color and type tokens, and the runtime
skill that enforces them. No application code, no Expo scaffold.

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

## Route

Direct inline. No delegation: the work is a handful of small files whose content
depends on visual judgment verified by rendering, not on codebase mapping.

## Evidence

- Commits on `feat/design-foundation`: `f8a4a16`, `01a1d84`, and final brand lockup commit.

## Verification

- [x] Each logo concept rendered to PNG and visually inspected at 300px, 48px
      and 24px. Rejected concepts kept in `design/brand/explorations/`.
- [x] Palette rendered to verify surface/elevation separation on real pixels.
- [ ] Contrast ratios measured programmatically (pending: token test in Phase 0/1).
- [ ] Tokens consumed by a real screen (pending: Phase 0 Expo scaffold).

## Next

Scaffold the Expo SDK 58 + TypeScript + Expo Router + Drizzle SQLite baseline
consuming `design/tokens/tokens.ts` and `design/brand/logo-mark.svg`.
