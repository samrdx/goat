/**
 * Goat design tokens — source of truth.
 *
 * Rules baked into these values (do not change them casually):
 *  - The neon accent is never used for body text on dark. Text is always `ink`.
 *  - Every surface/text pair below meets WCAG AA at its intended size.
 *  - Weights are stored in kg everywhere; the UI formats, it never converts state.
 */

export const color = {
  /** App background. Not pure black: pure black crushes elevation on OLED. */
  bg: '#0A0B0D',
  /** Cards and sheets resting on `bg`. */
  surface: '#131519',
  /** Anything floating above a surface: modals, active set row, popovers. */
  surfaceRaised: '#1B1E24',
  /** Hairlines and dividers. */
  border: '#2A2E36',

  /** Primary readable text. */
  ink: '#F2F5F8',
  /** Labels, secondary metadata. */
  inkSecondary: '#98A1AD',
  /** Disabled and decorative only. Never load-bearing information. */
  inkMuted: '#6B7480',

  /** The one loud color. Backgrounds, icons, focus rings, PR moments. */
  accent: '#C6FF00',
  /** Pressed/hover state of accent surfaces. */
  accentPressed: '#A8DB00',
  /** Accent at low opacity for tints. Pre-computed, not rgba(), so it is testable. */
  accentSubtle: '#1E2A00',

  /** Translucent `surface` for the floating tab bar: content shows through, blur adds depth on web/iOS. */
  glass: 'rgba(19, 21, 25, 0.88)',
  /** Translucent `bg` behind an open tray, so the screen stays visible but quiet. */
  scrim: 'rgba(10, 11, 13, 0.72)',

  danger: '#FF4D4D',
  warning: '#FFB020',
  success: '#3DDC84',
} as const;

export const font = {
  /** Condensed display face. Hero numbers, screen titles, PR celebrations. */
  display: 'BarlowCondensed_700Bold',
  displayMedium: 'BarlowCondensed_600SemiBold',
  /** Everything interactive or readable in a table. */
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemibold: 'Inter_600SemiBold',
} as const;

export const fontSize = {
  displayXl: 56,
  display: 44,
  title: 28,
  headline: 22,
  body: 17,
  callout: 15,
  caption: 13,
  micro: 11,
} as const;

export const lineHeight = {
  displayXl: 60,
  display: 48,
  title: 32,
  headline: 28,
  body: 24,
  callout: 20,
  caption: 18,
  micro: 14,
} as const;

/** 4pt grid. Nothing in the UI may use a value outside this scale. */
export const space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 64,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const size = {
  /** Minimum hit target. Below this, the app is unusable with sweaty hands. */
  touchMin: 56,
  /** Set row height. Deliberately large: it is tapped hundreds of times a week. */
  setRow: 64,
  tabBar: 84,
  /** Floating pill tab bar: 4pt padding + 64pt items, so every tab keeps a 56pt+ target. */
  floatingBar: 72,
  /** Blur radius behind glass surfaces (web and iOS); a no-op where unsupported. */
  glassBlur: 24,
  icon: 24,
  /** 1px hairline for dividers and outlined controls. A token, not arithmetic. */
  hairline: 1,
  /** 2px left bar marking the active set. */
  activeBar: 2,
} as const;

export const motion = {
  /** Set completion, PR reveal. */
  quick: 160,
  /** Screen transitions. */
  base: 240,
  /** Rest timer pulsing. */
  slow: 400,
} as const;

export const tokens = { color, font, fontSize, lineHeight, space, radius, size, motion };
