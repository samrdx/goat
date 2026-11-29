/**
 * Props that mark a purely decorative `<Svg>` for the platform.
 *
 * On native, `accessible={false}` keeps the icon out of the accessibility
 * tree. On web the same prop leaks into the DOM `<svg>` element, where React
 * rejects it; `svg-a11y.web.ts` carries the DOM equivalent instead.
 */
export const decorativeSvg = { accessible: false } as const;
