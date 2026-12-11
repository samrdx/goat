import { normalizeExerciseKey } from '@/domain/exercise-name';

describe('normalizeExerciseKey', () => {
  it('trims and lowercases', () => {
    expect(normalizeExerciseKey('  Press Banca  ')).toBe('press banca');
  });

  it('drops the standalone word "de" and collapses the gap it leaves', () => {
    expect(normalizeExerciseKey('Curl de bíceps')).toBe('curl bíceps');
    expect(normalizeExerciseKey('Extensión de Cuádriceps')).toBe('extensión cuádriceps');
  });

  it('keeps "de" when it is only part of a word', () => {
    expect(normalizeExerciseKey('Desplante')).toBe('desplante');
    expect(normalizeExerciseKey('Remo con mancuerda')).toBe('remo con mancuerda');
  });

  it('collapses runs of whitespace into one space', () => {
    expect(normalizeExerciseKey('Press   inclinado\tcon  barra')).toBe('press inclinado con barra');
  });

  it('makes spelling variants of one exercise equal', () => {
    expect(normalizeExerciseKey('Curl de Biceps')).toBe(normalizeExerciseKey('curl  biceps'));
  });
});
