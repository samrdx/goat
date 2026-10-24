# Design Space — in-app component gallery

**Objective:** give the design phase a surface that shows the real render, on the real device, without waiting for an external tool decision.

**Why:** Pi is evaluating Penpot / Open Pencil / tldraw. None of them export to React Native. Meanwhile the ground truth for this app is what the primitive looks like on the phone, with its real fonts, real 56px targets and real contrasts. The gallery is that truth, and it costs one route.

**Route:** `/gallery` (`app/gallery.tsx` → `src/features/gallery/gallery-screen.tsx`), reachable from Ajustes → "Galería de componentes".

**Contents:** colour swatches printed from the tokens, type specimen, all button variants including disabled, both card variants, kg and reps steppers, `SetRow` in pending/active/completed, `RestTimer`, and `PRBadge` for all three PR kinds.

## What this screen is for

1. **Catch token drift by eye.** Every value on screen is printed from `design/tokens/tokens.ts`; if a swatch name and its hex disagree, it is visible.
2. **Answer the `SetRow` width question with evidence.** The open defect is that `SetRow` only increments. The candidate fix is an inline stepper, and the risk is that two 56px minus/plus pairs plus the value plus the 56px check button do not fit a phone row at 64px height. Rendering it at real width settles it.
3. **Review states you cannot reach in the app yet.** Active and completed set rows have no flow behind them in Phase 2, so the gallery is the only way to see them.

## Deliberately out of scope

- No interaction wiring beyond local state; the gallery never talks to data.
- No navigation into flows; it is a specimen sheet, not a prototype.
- No test file: it is a development-only screen whose acceptance is visual review on a device. Its risk is aesthetic, not behavioural, and a snapshot would only pin the current arrangement.

## Checks

- `npm run verify` green.
- `npx expo export --platform android` produces a bundle.
- Manual: open `Ajustes → Galería` in Expo Go on the iPhone and confirm every section renders with no clipped control.
