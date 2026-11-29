import { decorativeSvg } from '@/ui/svg-a11y';
import { decorativeSvg as decorativeSvgWeb } from '@/ui/svg-a11y.web';

describe('svg-a11y (native)', () => {
  it('hides a decorative svg from the accessibility tree on native', () => {
    expect(decorativeSvg).toEqual({ accessible: false });
  });
});

describe('svg-a11y (web)', () => {
  it('hides a decorative svg from the DOM without RN-only props', () => {
    expect(decorativeSvgWeb).toEqual({ 'aria-hidden': true });
    expect(decorativeSvgWeb).not.toHaveProperty('accessible');
  });
});
