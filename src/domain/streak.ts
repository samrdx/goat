import { normalizeExerciseKey } from './exercise-name';
import type { SavedRoutine } from './routine';
import type { WorkoutSession } from './types';

/**
 * The week streak: which days of the current Monday-to-Sunday week the lifter
 * trained, and whether the routine they started that day was completed.
 *
 * Pure: it receives sessions, routines and exercise names already read, and the
 * time zone to read the calendar in. A day is a local calendar day written
 * `YYYY-MM-DD`, which sorts as text.
 */

export type StreakStatus = 'completed' | 'attended' | 'missed' | 'upcoming';

export interface StreakDay {
  /** Local calendar day, `YYYY-MM-DD`. */
  date: string;
  status: StreakStatus;
}

export interface WeekStreak {
  /** Always seven days, Monday first. */
  days: StreakDay[];
  /** Days with status `attended` or `completed`. */
  attendedCount: number;
}

export interface WeekStreakInput {
  now: Date | string | number;
  /** IANA zone name; omitted means the device's own time zone. */
  timeZone?: string;
  sessions: readonly WorkoutSession[];
  routines: readonly SavedRoutine[];
  /** Exercise id to catalogue name, to match session exercises against routine names. */
  exerciseNames: Readonly<Record<string, string>>;
}

const pad = (value: number) => String(value).padStart(2, '0');

function toDate(value: Date | string | number): Date {
  return value instanceof Date ? value : new Date(value);
}

/** The local calendar day of an instant, `YYYY-MM-DD`, in `timeZone` or the device's. */
export function localDay(instant: Date | string | number, timeZone?: string): string {
  const date = toDate(instant);
  if (timeZone === undefined) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function parseDay(day: string): number {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return Date.UTC(year, month - 1, date);
}

function formatDay(utcMs: number): string {
  const date = new Date(utcMs);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The seven local days, Monday to Sunday, of the week that contains `now`. */
export function weekDays(now: Date | string | number, timeZone?: string): string[] {
  const todayMs = parseDay(localDay(now, timeZone));
  const sinceMonday = (new Date(todayMs).getUTCDay() + 6) % 7;
  const mondayMs = todayMs - sinceMonday * DAY_MS;
  return Array.from({ length: 7 }, (_, index) => formatDay(mondayMs + index * DAY_MS));
}

function hasSet(session: WorkoutSession): boolean {
  return session.exercises.some((exercise) => exercise.sets.length > 0);
}

/** True when the session's routine still exists and each of its exercises has a set. */
function completesRoutine(
  session: WorkoutSession,
  routinesById: ReadonlyMap<string, SavedRoutine>,
  exerciseNames: Readonly<Record<string, string>>,
): boolean {
  if (session.routineId === null) {
    return false;
  }
  const routine = routinesById.get(session.routineId);
  if (!routine) {
    return false;
  }
  const trained = new Set<string>();
  for (const exercise of session.exercises) {
    const name = exerciseNames[exercise.exerciseId];
    if (exercise.sets.length > 0 && name !== undefined) {
      trained.add(normalizeExerciseKey(name));
    }
  }
  return routine.exerciseNames.every((name) => trained.has(normalizeExerciseKey(name)));
}

export function buildWeekStreak(input: WeekStreakInput): WeekStreak {
  const { timeZone, exerciseNames } = input;
  const dates = weekDays(input.now, timeZone);
  const today = localDay(input.now, timeZone);
  const routinesById = new Map(input.routines.map((routine) => [routine.id, routine]));

  const attended = new Set<string>();
  const completed = new Set<string>();
  for (const session of input.sessions) {
    if (!hasSet(session)) {
      continue;
    }
    const day = localDay(session.startedAt, timeZone);
    attended.add(day);
    if (completesRoutine(session, routinesById, exerciseNames)) {
      completed.add(day);
    }
  }

  const days = dates.map<StreakDay>((date) => {
    // A day after today has not happened yet, whatever a skewed clock or an
    // imported backup says about it.
    if (date > today) {
      return { date, status: 'upcoming' };
    }
    if (completed.has(date)) {
      return { date, status: 'completed' };
    }
    if (attended.has(date)) {
      return { date, status: 'attended' };
    }
    return { date, status: date < today ? 'missed' : 'upcoming' };
  });

  return {
    days,
    attendedCount: days.filter((day) => day.status === 'completed' || day.status === 'attended')
      .length,
  };
}
