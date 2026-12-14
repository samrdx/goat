import type { SavedRoutine } from '@/domain/routine';
import { buildWeekStreak, localDay, weekDays } from '@/domain/streak';
import type { WorkoutSession } from '@/domain/types';

/** Santiago is UTC-3 all December 2026 (summer time); Tokyo is UTC+9 year-round. */
const SANTIAGO = 'America/Santiago';
const TOKYO = 'Asia/Tokyo';

/** Wednesday 2026-12-09, midday in Santiago. The week is Mon 7 to Sun 13. */
const NOW = '2026-12-09T15:00:00.000Z';

const NAMES: Record<string, string> = {
  bench: 'Press banca',
  row: 'Remo con barra',
  curl: 'Curl de bíceps',
};

const PUSH: SavedRoutine = {
  id: 'r-push',
  name: 'Empuje',
  subtitle: '',
  exerciseNames: ['Press banca', 'Curl de bíceps'],
  level: 'beginner',
  goal: 'general',
  equipment: 'gym',
  createdAt: '2026-10-01T10:00:00.000Z',
};

/** `exercises` maps an exercise id to how many sets were logged on it. */
function session(
  id: string,
  startedAt: string,
  exercises: Record<string, number>,
  routineId: string | null = null,
): WorkoutSession {
  return {
    id,
    name: null,
    startedAt,
    finishedAt: null,
    notes: null,
    routineId,
    targetOverrides: {},
    exercises: Object.entries(exercises).map(([exerciseId, setCount], index) => ({
      id: `${id}-${exerciseId}`,
      sessionId: id,
      exerciseId,
      position: index + 1,
      notes: null,
      timedSets: [],
      sets: Array.from({ length: setCount }, (_, setIndex) => ({
        id: `${id}-${exerciseId}-${setIndex + 1}`,
        sessionExerciseId: `${id}-${exerciseId}`,
        setNumber: setIndex + 1,
        weightKg: 60,
        reps: 8,
        rir: null,
        isWarmup: false,
        completedAt: startedAt,
      })),
    })),
  };
}

function streak(
  sessions: WorkoutSession[],
  options: { now?: string; timeZone?: string; routines?: SavedRoutine[] } = {},
) {
  return buildWeekStreak({
    now: options.now ?? NOW,
    timeZone: options.timeZone ?? SANTIAGO,
    sessions,
    routines: options.routines ?? [PUSH],
    exerciseNames: NAMES,
  });
}

const statuses = (result: ReturnType<typeof streak>) => result.days.map((day) => day.status);

describe('localDay', () => {
  it('returns the calendar day of the instant in the given time zone', () => {
    expect(localDay('2026-12-10T02:30:00.000Z', SANTIAGO)).toBe('2026-12-09');
    expect(localDay('2026-12-10T02:30:00.000Z', TOKYO)).toBe('2026-12-10');
  });

  it('flips exactly at local midnight', () => {
    expect(localDay('2026-12-07T02:59:59.999Z', SANTIAGO)).toBe('2026-12-06');
    expect(localDay('2026-12-07T03:00:00.000Z', SANTIAGO)).toBe('2026-12-07');
  });

  it('uses the device time zone when none is given', () => {
    const iso = '2026-12-09T15:00:00.000Z';
    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, '0');
    expect(localDay(iso)).toBe(
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    );
  });
});

describe('weekDays', () => {
  it('lists seven days from Monday to Sunday around a midweek instant', () => {
    expect(weekDays(NOW, SANTIAGO)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
  });

  it('starts the week at local Monday 00:00 and not a millisecond earlier', () => {
    expect(weekDays('2026-12-07T03:00:00.000Z', SANTIAGO)[0]).toBe('2026-12-07');
    expect(weekDays('2026-12-07T02:59:59.999Z', SANTIAGO)[0]).toBe('2026-11-30');
  });

  it('ends the week at local Sunday 23:59:59.999 and rolls over after it', () => {
    expect(weekDays('2026-12-14T02:59:59.999Z', SANTIAGO)[6]).toBe('2026-12-13');
    expect(weekDays('2026-12-14T03:00:00.000Z', SANTIAGO)[0]).toBe('2026-12-14');
  });

  it('crosses month and year boundaries', () => {
    expect(weekDays('2026-12-30T15:00:00.000Z', SANTIAGO)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });

  it('depends on the time zone of the viewer', () => {
    // Sunday evening in Santiago is already Monday in Tokyo.
    const instant = '2026-12-14T01:00:00.000Z';
    expect(weekDays(instant, SANTIAGO)[0]).toBe('2026-12-07');
    expect(weekDays(instant, TOKYO)[0]).toBe('2026-12-14');
  });
});

describe('buildWeekStreak', () => {
  it('returns seven days Monday to Sunday with no sessions: past missed, today and future upcoming', () => {
    const result = streak([]);

    expect(result.days.map((day) => day.date)).toEqual(weekDays(NOW, SANTIAGO));
    expect(statuses(result)).toEqual([
      'missed',
      'missed',
      'upcoming',
      'upcoming',
      'upcoming',
      'upcoming',
      'upcoming',
    ]);
    expect(result.attendedCount).toBe(0);
  });

  it('keeps a future day upcoming and out of the count even when a session is dated there', () => {
    const result = streak([session('s1', '2026-12-12T13:00:00.000Z', { bench: 3 })]);

    expect(statuses(result)[5]).toBe('upcoming');
    expect(result.attendedCount).toBe(0);
  });

  it('marks a past day with a session and sets as attended when no routine was applied', () => {
    const result = streak([session('s1', '2026-12-08T13:00:00.000Z', { bench: 3 })]);

    expect(statuses(result)[1]).toBe('attended');
    expect(result.attendedCount).toBe(1);
  });

  it('marks the day completed when every exercise of the routine has a set in that session', () => {
    const result = streak([
      session('s1', '2026-12-08T13:00:00.000Z', { bench: 3, curl: 1, row: 2 }, 'r-push'),
    ]);

    expect(statuses(result)[1]).toBe('completed');
    expect(result.attendedCount).toBe(1);
  });

  it('does not complete a routine with one exercise missing', () => {
    const result = streak([session('s1', '2026-12-08T13:00:00.000Z', { bench: 3 }, 'r-push')]);

    expect(statuses(result)[1]).toBe('attended');
  });

  it('does not complete a routine whose exercise was added to the session but has no set', () => {
    const result = streak([
      session('s1', '2026-12-08T13:00:00.000Z', { bench: 3, curl: 0 }, 'r-push'),
    ]);

    expect(statuses(result)[1]).toBe('attended');
  });

  it('matches routine exercise names with the shared normalization', () => {
    const routine = { ...PUSH, exerciseNames: ['  PRESS  banca ', 'Curl bíceps'] };

    const result = streak(
      [session('s1', '2026-12-08T13:00:00.000Z', { bench: 1, curl: 1 }, 'r-push')],
      {
        routines: [routine],
      },
    );

    expect(statuses(result)[1]).toBe('completed');
  });

  it('keeps a session attended, not completed, when its routine was deleted later', () => {
    const result = streak([
      session('s1', '2026-12-08T13:00:00.000Z', { bench: 3, curl: 1 }, 'r-gone'),
    ]);

    expect(statuses(result)[1]).toBe('attended');
    expect(result.attendedCount).toBe(1);
  });

  it('does not count a session with zero sets as attended', () => {
    const result = streak([
      session('empty', '2026-12-08T13:00:00.000Z', {}, 'r-push'),
      session('no-sets', '2026-12-08T14:00:00.000Z', { bench: 0 }),
    ]);

    expect(statuses(result)[1]).toBe('missed');
    expect(result.attendedCount).toBe(0);
  });

  it('counts a session on the day it started even when it crosses midnight', () => {
    // Starts Tuesday 23:30 in Santiago (Wednesday 02:30Z), sets land after midnight.
    const crossing = session('late', '2026-12-09T02:30:00.000Z', { bench: 2 });
    const firstSet = crossing.exercises[0]?.sets[0];
    if (firstSet) {
      firstSet.completedAt = '2026-12-09T04:10:00.000Z';
    }

    const result = streak([crossing]);

    expect(statuses(result)[1]).toBe('attended');
    expect(statuses(result)[2]).toBe('upcoming');
  });

  it('uses the local day of the viewer to place a session', () => {
    const sessions = [session('s1', '2026-12-10T02:30:00.000Z', { bench: 1 })];

    // 23:30 Wednesday in Santiago, 11:30 Thursday in Tokyo.
    expect(statuses(streak(sessions, { timeZone: SANTIAGO }))[2]).toBe('attended');
    expect(statuses(streak(sessions, { timeZone: SANTIAGO }))[3]).toBe('upcoming');
    expect(statuses(streak(sessions, { timeZone: TOKYO }))[3]).toBe('attended');
  });

  it('shows today as attended once a set is logged, and as upcoming before', () => {
    const today = session('today', '2026-12-09T14:00:00.000Z', { bench: 1 });

    expect(statuses(streak([today]))[2]).toBe('attended');
    expect(statuses(streak([]))[2]).toBe('upcoming');
  });

  it('keeps the first and last day of the week inside the window', () => {
    const monday = session('mon', '2026-12-07T03:00:00.000Z', { bench: 1 });
    const sunday = session('sun', '2026-12-14T02:59:59.999Z', { bench: 1 });

    const result = streak([monday, sunday], { now: '2026-12-13T20:00:00.000Z' });

    expect(statuses(result)[0]).toBe('attended');
    expect(statuses(result)[6]).toBe('attended');
    expect(result.attendedCount).toBe(2);
  });

  it('ignores sessions that started outside the week', () => {
    const result = streak([
      session('before', '2026-12-07T02:59:59.999Z', { bench: 1 }),
      session('after', '2026-12-14T03:00:00.000Z', { bench: 1 }),
    ]);

    expect(result.attendedCount).toBe(0);
  });

  it('lets a completed session win over an attended one on the same day', () => {
    const result = streak([
      session('a', '2026-12-08T13:00:00.000Z', { bench: 1 }),
      session('b', '2026-12-08T18:00:00.000Z', { bench: 1, curl: 1 }, 'r-push'),
    ]);

    expect(statuses(result)[1]).toBe('completed');
    expect(result.attendedCount).toBe(1);
  });

  it('counts attended and completed days but not missed or upcoming ones', () => {
    const result = streak([
      session('a', '2026-12-07T13:00:00.000Z', { bench: 1, curl: 1 }, 'r-push'),
      session('b', '2026-12-09T13:00:00.000Z', { row: 1 }),
    ]);

    expect(statuses(result)).toEqual([
      'completed',
      'missed',
      'attended',
      'upcoming',
      'upcoming',
      'upcoming',
      'upcoming',
    ]);
    expect(result.attendedCount).toBe(2);
  });

  it('accepts now as a Date and as epoch milliseconds', () => {
    const base = {
      timeZone: SANTIAGO,
      sessions: [],
      routines: [PUSH],
      exerciseNames: NAMES,
    };
    const expected = buildWeekStreak({ ...base, now: NOW });

    expect(buildWeekStreak({ ...base, now: new Date(NOW) })).toEqual(expected);
    expect(buildWeekStreak({ ...base, now: Date.parse(NOW) })).toEqual(expected);
  });
});
