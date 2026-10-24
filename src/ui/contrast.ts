/**
 * WCAG 2.1 contrast helpers.
 *
 * The design system claims specific contrast guarantees; those claims are
 * pinned by `__tests__/design/tokens.test.ts` so a palette tweak cannot
 * silently break legibility in the gym.
 */

const HEX_PATTERN = /^#([0-9a-f]{6})$/i;

function parseHex(hex: string): [number, number, number] {
  const match = HEX_PATTERN.exec(hex.trim());
  if (!match?.[1]) {
    throw new Error(`Unsupported color format: ${hex}. Expected #rrggbb.`);
  }
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

/** Linearizes one sRGB channel per WCAG 2.1 section 1.4.3. */
function linearize(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/** Returns the contrast ratio between two colors, from 1 to 21. */
export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}
