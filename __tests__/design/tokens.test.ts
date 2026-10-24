import { contrastRatio } from '@/ui/contrast';
import { color, size, space } from '@/ui/theme';

describe('Goat design tokens', () => {
  describe('contrast', () => {
    it('keeps primary text at WCAG AAA on every dark surface', () => {
      expect(contrastRatio(color.ink, color.bg)).toBeGreaterThanOrEqual(15);
      expect(contrastRatio(color.ink, color.surface)).toBeGreaterThanOrEqual(13);
      expect(contrastRatio(color.ink, color.surfaceRaised)).toBeGreaterThanOrEqual(11);
    });

    it('keeps secondary text at WCAG AA on every dark surface', () => {
      expect(contrastRatio(color.inkSecondary, color.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(color.inkSecondary, color.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(color.inkSecondary, color.surfaceRaised)).toBeGreaterThanOrEqual(4.5);
    });

    it('keeps dark text on the neon accent readable for primary buttons', () => {
      expect(contrastRatio(color.bg, color.accent)).toBeGreaterThanOrEqual(10);
    });
  });

  describe('geometry', () => {
    it('never lets a touch target fall below the gym minimum', () => {
      expect(size.touchMin).toBeGreaterThanOrEqual(56);
      expect(size.setRow).toBeGreaterThanOrEqual(64);
    });

    it('keeps every spacing value on the 4pt grid', () => {
      for (const value of Object.values(space)) {
        expect(value % 4).toBe(0);
      }
    });
  });
});
