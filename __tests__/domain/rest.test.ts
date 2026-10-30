import {
  DEFAULT_REST_SECONDS,
  MAX_REST_SECONDS,
  MIN_REST_SECONDS,
  normalizeRestSeconds,
  parseStoredRestSeconds,
} from '@/domain/rest';

describe('rest duration contract', () => {
  it('exposes the 15 second grid inside 15 to 300 with a 90 second default', () => {
    expect(DEFAULT_REST_SECONDS).toBe(90);
    expect(MIN_REST_SECONDS).toBe(15);
    expect(MAX_REST_SECONDS).toBe(300);
  });

  it('passes through values already on the grid', () => {
    expect(normalizeRestSeconds(90)).toBe(90);
    expect(normalizeRestSeconds(120)).toBe(120);
    expect(normalizeRestSeconds(15)).toBe(15);
    expect(normalizeRestSeconds(300)).toBe(300);
  });

  it('snaps off-grid values to the nearest 15 seconds', () => {
    expect(normalizeRestSeconds(87)).toBe(90);
    expect(normalizeRestSeconds(100)).toBe(105);
    expect(normalizeRestSeconds(112)).toBe(105);
  });

  it('clamps below the minimum and above the maximum', () => {
    expect(normalizeRestSeconds(5)).toBe(MIN_REST_SECONDS);
    expect(normalizeRestSeconds(0)).toBe(MIN_REST_SECONDS);
    expect(normalizeRestSeconds(1000)).toBe(MAX_REST_SECONDS);
  });

  it('falls back to the default for non-finite input', () => {
    expect(normalizeRestSeconds(Number.NaN)).toBe(DEFAULT_REST_SECONDS);
    expect(normalizeRestSeconds(Number.POSITIVE_INFINITY)).toBe(DEFAULT_REST_SECONDS);
  });

  it('reads the default for a missing or unparseable stored row', () => {
    expect(parseStoredRestSeconds(null)).toBe(DEFAULT_REST_SECONDS);
    expect(parseStoredRestSeconds(undefined)).toBe(DEFAULT_REST_SECONDS);
    expect(parseStoredRestSeconds('')).toBe(DEFAULT_REST_SECONDS);
    expect(parseStoredRestSeconds('  ')).toBe(DEFAULT_REST_SECONDS);
    expect(parseStoredRestSeconds('abc')).toBe(DEFAULT_REST_SECONDS);
  });

  it('normalizes a stored numeric string', () => {
    expect(parseStoredRestSeconds('120')).toBe(120);
    expect(parseStoredRestSeconds(' 120 ')).toBe(120);
    expect(parseStoredRestSeconds('1000')).toBe(MAX_REST_SECONDS);
    expect(parseStoredRestSeconds('87')).toBe(90);
  });
});
