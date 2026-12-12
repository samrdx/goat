import {
  formatElapsedSince,
  formatElapsedSinceAccessible,
  formatStartedLabel,
  formatTimeAgo,
  msUntilNextMinuteTick,
} from '@/features/history/session-format';

const SEC = 1_000;
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

function localIso(year: number, monthIndex: number, day: number, hour: number, minute: number) {
  return new Date(year, monthIndex, day, hour, minute, 0, 0).toISOString();
}

function localMs(year: number, monthIndex: number, day: number, hour: number, minute: number) {
  return new Date(year, monthIndex, day, hour, minute, 0, 0).getTime();
}

describe('formatElapsedSince', () => {
  const startedAt = '2026-12-08T18:05:00.000Z';
  const startMs = Date.parse(startedAt);

  it('returns "lleva menos de 1 min" for a future startedAt (clock skew)', () => {
    expect(formatElapsedSince(startedAt, startMs - 30 * SEC)).toBe('lleva menos de 1 min');
  });

  it('returns "lleva menos de 1 min" at 0 s and 59 s', () => {
    expect(formatElapsedSince(startedAt, startMs)).toBe('lleva menos de 1 min');
    expect(formatElapsedSince(startedAt, startMs + 59 * SEC)).toBe('lleva menos de 1 min');
  });

  it('returns "lleva N min" between 1 min and 59 min', () => {
    expect(formatElapsedSince(startedAt, startMs + 1 * MIN)).toBe('lleva 1 min');
    expect(formatElapsedSince(startedAt, startMs + 42 * MIN)).toBe('lleva 42 min');
    expect(formatElapsedSince(startedAt, startMs + 59 * MIN)).toBe('lleva 59 min');
    expect(formatElapsedSince(startedAt, startMs + 59 * MIN + 59 * SEC)).toBe('lleva 59 min');
  });

  it('returns "lleva H h MM min" with zero-padded minutes from 60 min up to 23 h 59 min', () => {
    expect(formatElapsedSince(startedAt, startMs + 60 * MIN)).toBe('lleva 1 h 00 min');
    expect(formatElapsedSince(startedAt, startMs + 1 * HOUR + 5 * MIN)).toBe('lleva 1 h 05 min');
    expect(formatElapsedSince(startedAt, startMs + 23 * HOUR + 59 * MIN)).toBe('lleva 23 h 59 min');
  });

  it('returns "lleva D d H h" at 24 h and beyond', () => {
    expect(formatElapsedSince(startedAt, startMs + 24 * HOUR)).toBe('lleva 1 d 0 h');
    expect(formatElapsedSince(startedAt, startMs + 1 * DAY + 2 * HOUR)).toBe('lleva 1 d 2 h');
    expect(formatElapsedSince(startedAt, startMs + 3 * DAY)).toBe('lleva 3 d 0 h');
  });
});

describe('formatElapsedSinceAccessible', () => {
  const startedAt = '2026-12-08T18:05:00.000Z';
  const startMs = Date.parse(startedAt);

  it('spells out units in Spanish across every range', () => {
    expect(formatElapsedSinceAccessible(startedAt, startMs - 10 * SEC)).toBe(
      'lleva menos de 1 minuto',
    );
    expect(formatElapsedSinceAccessible(startedAt, startMs + 59 * SEC)).toBe(
      'lleva menos de 1 minuto',
    );
    expect(formatElapsedSinceAccessible(startedAt, startMs + 1 * MIN)).toBe('lleva 1 minuto');
    expect(formatElapsedSinceAccessible(startedAt, startMs + 42 * MIN)).toBe('lleva 42 minutos');
    expect(formatElapsedSinceAccessible(startedAt, startMs + 60 * MIN)).toBe('lleva 1 hora');
    expect(formatElapsedSinceAccessible(startedAt, startMs + 1 * HOUR + 5 * MIN)).toBe(
      'lleva 1 hora y 5 minutos',
    );
    expect(formatElapsedSinceAccessible(startedAt, startMs + 23 * HOUR + 59 * MIN)).toBe(
      'lleva 23 horas y 59 minutos',
    );
    expect(formatElapsedSinceAccessible(startedAt, startMs + 24 * HOUR)).toBe('lleva 1 día');
    expect(formatElapsedSinceAccessible(startedAt, startMs + 1 * DAY + 2 * HOUR)).toBe(
      'lleva 1 día y 2 horas',
    );
    expect(formatElapsedSinceAccessible(startedAt, startMs + 3 * DAY)).toBe('lleva 3 días');
  });
});

describe('formatStartedLabel', () => {
  it('omits the day on the same calendar day', () => {
    const startedAt = localIso(2026, 11, 8, 18, 5);
    const nowMs = localMs(2026, 11, 8, 18, 47);
    expect(formatStartedLabel(startedAt, nowMs)).toBe('Empezó 18:05');
  });

  it('uses "ayer" on the previous calendar day, including across a year boundary', () => {
    expect(formatStartedLabel(localIso(2026, 11, 7, 21, 30), localMs(2026, 11, 8, 23, 30))).toBe(
      'Empezó ayer 21:30',
    );
    expect(formatStartedLabel(localIso(2026, 11, 31, 23, 30), localMs(2027, 0, 1, 0, 30))).toBe(
      'Empezó ayer 23:30',
    );
  });

  it('includes day and short month for sessions older than yesterday', () => {
    const startedAt = localIso(2026, 11, 5, 21, 30);
    const nowMs = localMs(2026, 11, 8, 21, 30);
    expect(formatStartedLabel(startedAt, nowMs)).toBe('Empezó 5 dic 21:30');
  });

  it('handles a future start on the same calendar day without throwing', () => {
    const startedAt = localIso(2026, 11, 8, 18, 5);
    const nowMs = localMs(2026, 11, 8, 18, 4);
    expect(formatStartedLabel(startedAt, nowMs)).toBe('Empezó 18:05');
  });
});

describe('msUntilNextMinuteTick', () => {
  const startedAt = '2026-12-08T18:05:00.000Z';
  const startMs = Date.parse(startedAt);

  it('aligns to the next minute boundary after startedAt', () => {
    expect(msUntilNextMinuteTick(startedAt, startMs)).toBe(60_000);
    expect(msUntilNextMinuteTick(startedAt, startMs + 15 * SEC)).toBe(45_000);
    expect(msUntilNextMinuteTick(startedAt, startMs + 59 * SEC + 999)).toBe(1);
    expect(msUntilNextMinuteTick(startedAt, startMs + 1 * MIN)).toBe(60_000);
    expect(msUntilNextMinuteTick(startedAt, startMs - 10 * SEC)).toBe(10_000);
  });
});

describe('formatTimeAgo', () => {
  const at = '2026-12-08T18:05:00.000Z';
  const atMs = Date.parse(at);

  it('says "hace menos de 1 min" under a minute and for a future instant', () => {
    expect(formatTimeAgo(at, atMs + 59 * SEC)).toBe('hace menos de 1 min');
    expect(formatTimeAgo(at, atMs - 5 * MIN)).toBe('hace menos de 1 min');
  });

  it('counts minutes under an hour and hours under a day', () => {
    expect(formatTimeAgo(at, atMs + 1 * MIN)).toBe('hace 1 min');
    expect(formatTimeAgo(at, atMs + 59 * MIN)).toBe('hace 59 min');
    expect(formatTimeAgo(at, atMs + 1 * HOUR)).toBe('hace 1 h');
    expect(formatTimeAgo(at, atMs + 23 * HOUR + 59 * MIN)).toBe('hace 23 h');
  });

  it('counts whole days from 24 hours on, singular for one', () => {
    expect(formatTimeAgo(at, atMs + 1 * DAY)).toBe('hace 1 día');
    expect(formatTimeAgo(at, atMs + 2 * DAY + 5 * HOUR)).toBe('hace 2 días');
  });

  it('falls back to an empty string for an unreadable date', () => {
    expect(formatTimeAgo('nope', atMs)).toBe('');
  });
});
