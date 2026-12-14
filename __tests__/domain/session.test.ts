import {
  ABANDONED_SESSION_IDLE_HOURS,
  isIdleBeyond,
  isSessionAbandoned,
  sessionActivityAt,
  sessionDurationMinutes,
} from '@/domain/session';
import type { WorkoutSession, WorkoutSet } from '@/domain/types';

function set(completedAt: string, overrides: Partial<WorkoutSet> = {}): WorkoutSet {
  return {
    id: `set-${completedAt}`,
    sessionExerciseId: 'se-1',
    setNumber: 1,
    weightKg: 80,
    reps: 8,
    rir: null,
    isWarmup: false,
    completedAt,
    ...overrides,
  };
}

function session(
  startedAt: string,
  finishedAt: string | null,
  sets: WorkoutSet[] = [],
): WorkoutSession {
  return {
    id: 'se-1',
    name: null,
    startedAt,
    finishedAt,
    notes: null,
    routineId: null,
    targetOverrides: {},
    exercises:
      sets.length === 0
        ? []
        : [
            {
              id: 'se-1',
              sessionId: 'se-1',
              exerciseId: 'ex-1',
              position: 0,
              notes: null,
              sets,
              timedSets: [],
            },
          ],
  };
}

const START = '2026-11-01T10:00:00.000Z';
const HOUR = 3_600_000;

describe('sessionActivityAt', () => {
  it('returns the start when nothing was logged', () => {
    expect(sessionActivityAt(session(START, null))).toBe(START);
  });

  it('returns the latest logged set, not the order the sets arrive in', () => {
    const late = new Date(Date.parse(START) + 2 * HOUR).toISOString();
    const mid = new Date(Date.parse(START) + HOUR).toISOString();
    expect(sessionActivityAt(session(START, null, [set(late), set(mid)]))).toBe(late);
  });
});

describe('sessionDurationMinutes', () => {
  it('measures from the start to the last set, ignoring when the session was closed', () => {
    const lastSet = new Date(Date.parse(START) + 65 * 60_000).toISOString();
    const closedFourDaysLater = new Date(Date.parse(START) + 96 * HOUR).toISOString();

    expect(sessionDurationMinutes(session(START, closedFourDaysLater, [set(lastSet)]))).toBe(65);
  });

  it('is zero for a session with nothing logged', () => {
    expect(
      sessionDurationMinutes(session(START, new Date(Date.parse(START) + 3 * HOUR).toISOString())),
    ).toBe(0);
  });

  it('never goes negative when the clock disagrees', () => {
    const beforeStart = new Date(Date.parse(START) - HOUR).toISOString();
    expect(sessionDurationMinutes(session(START, null, [set(beforeStart)]))).toBe(0);
  });
});

describe('isIdleBeyond and isSessionAbandoned', () => {
  const now = Date.parse(START) + 13 * HOUR;

  it('uses twelve hours as the default threshold', () => {
    expect(ABANDONED_SESSION_IDLE_HOURS).toBe(12);
  });

  it('is true past the threshold and false before it', () => {
    const elevenHoursAgo = new Date(now - 11 * HOUR).toISOString();
    const thirteenHoursAgo = new Date(now - 13 * HOUR).toISOString();

    expect(isIdleBeyond(elevenHoursAgo, now)).toBe(false);
    expect(isIdleBeyond(thirteenHoursAgo, now)).toBe(true);
  });

  it('judges the session by its last set, so a fresh set keeps it alive', () => {
    const oldStart = new Date(now - 30 * HOUR).toISOString();
    const recentSet = new Date(now - HOUR).toISOString();

    expect(isSessionAbandoned(session(oldStart, null), now)).toBe(true);
    expect(isSessionAbandoned(session(oldStart, null, [set(recentSet)]), now)).toBe(false);
  });

  it('does not call a session abandoned when the timestamp is unreadable', () => {
    expect(isIdleBeyond('not-a-date', now)).toBe(false);
  });
});
