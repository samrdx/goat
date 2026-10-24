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
- [x] T3 — Explore logo concepts. Six marks rendered and compared at 24/48/300px;
      five rejected (bull-like head, generic G, antenna-like blades).
- [x] T4 — Select `logo-ram.svg`; it holds silhouette at 24px.
- [x] T5 — Write `design/tokens/tokens.ts` with color, type, spacing, radius,
      size, and motion scales.
- [x] T6 — Write `design/brand/brand.md` with palette rationale, typography
      rules, logo usage, and voice.
- [x] T7 — Create the `goat-design` runtime skill so future UI work loads the
      contract automatically.

## Route

Direct inline. No delegation: the work is a handful of small files whose content
depends on visual judgment I had to verify by rendering, not on codebase mapping.

## Verification

- [x] Each logo concept rendered to PNG and visually inspected at 300px, 48px
      and 24px. Rejected concepts kept in `design/brand/explorations/`.
- [x] Palette rendered to verify surface/elevation separation on real pixels.
- [ ] Contrast ratios measured programmatically (pending: token test in Fase 1).
- [ ] Tokens consumed by a real screen (pending: Fase 2).

## Next

Choose final mark, then scaffold the Expo app consuming `tokens.ts`.
