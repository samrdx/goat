/**
 * Web variant of `decorativeSvg`: `aria-hidden` is the DOM way to keep a
 * decorative icon out of the accessibility tree. RN-only props must not reach
 * the DOM `<svg>` — React rejects `accessible` with "Received `false` for a
 * non-boolean attribute".
 */
export const decorativeSvg = { 'aria-hidden': true } as const;
