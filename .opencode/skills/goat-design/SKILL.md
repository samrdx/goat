---
name: goat-design
description: "Trigger: Goat UI, screen, component, style, color, typography, design system. Apply Goat's dark tokens and accessibility rules before writing UI."
license: Apache-2.0
metadata:
  author: "samrdx"
  version: "1.0"
---

# Skill: Goat Design System

## Activation Contract

Load before writing or reviewing any Goat UI code: screens, components, styles,
design tokens, icons, or mockups.

## Hard Rules

- Import every color, size, and spacing value from `design/tokens/tokens.ts`.
  Never hardcode a hex, a radius, or a pixel gap in a component.
- The neon `accent` is never body text, never a data value, and never large-area
  fill. It is for primary button backgrounds, active icons, focus rings, and PR
  moments only.
- All numeric data (weights, reps, volume) uses `ink` with
  `fontVariant: ['tabular-nums']`. Never the condensed display face in a column.
- Minimum hit target is 56px. A control below that is a bug, not a preference.
- The UI never touches SQLite directly. It calls a repository from
  `src/data/repositories/`.
- Weights live in kg in the database. Convert only when formatting for display.

## Decision Gates

| Need | Use |
|---|---|
| Primary action on a screen | `accent` background, `bg` text, 56px height |
| Secondary action | Transparent, `border` 1px, `ink` text |
| Destructive action | `danger` text, confirm sheet, never a filled red button |
| Active/selected state | `surfaceRaised` fill plus 2px `accent` left edge |
| Set completed | Row dims to `inkSecondary`, check icon in `accent` |
| New PR | Single `accent` flash plus one haptic, no confetti |

## Execution Steps

1. Read `design/tokens/tokens.ts` and `design/brand/brand.md`.
2. Build with existing components in `src/ui/components/` before creating new ones.
3. Verify the screen at 320px width and with the system font scaled to 130%.
4. Confirm no literal color, spacing, or radius appears in the diff.

## Output Contract

Report the components reused, the tokens used, and any missing token instead of
inventing a value.

## References

- `design/tokens/tokens.ts` — normative token source.
- `design/brand/brand.md` — palette rationale, typography rules, voice.
