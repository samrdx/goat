import { normalizeExerciseKey } from './exercise-name';
import {
  effectiveTargets,
  type RoutineExerciseTarget,
  type SavedRoutine,
  type TimedBlock,
} from './routine';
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

function hasWork(session: WorkoutSession): boolean {
  return session.exercises.some(
    (exercise) => exercise.sets.length > 0 || exercise.timedSets.length > 0,
  );
}

/** The normalized catalogue name of a session exercise, or null when it is unknown. */
function normalizedName(
  exerciseId: string,
  exerciseNames: Readonly<Record<string, string>>,
): string | null {
  const name = exerciseNames[exerciseId];
  return name === undefined ? null : normalizeExerciseKey(name);
}

/**
 * Sets that count toward a target, by normalized exercise name: working sets
 * (warm-ups do not count) plus timed sets outside a routine block, which is how
 * a target in seconds (a plank) is logged.
 */
function countTargetSets(
  session: WorkoutSession,
  exerciseNames: Readonly<Record<string, string>>,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const exercise of session.exercises) {
    const key = normalizedName(exercise.exerciseId, exerciseNames);
    if (key === null) {
      continue;
    }
    const working = exercise.sets.filter((set) => !set.isWarmup).length;
    const timed = exercise.timedSets.filter((set) => set.blockName === null).length;
    counts.set(key, (counts.get(key) ?? 0) + working + timed);
  }
  return counts;
}

/**
 * True when every target has its sets. Each logged set counts for one target
 * only: an exercise's own sets are assigned first, then the sets of its
 * alternatives fill what is still missing, so an alternative that is also a
 * target of the routine cannot satisfy two entries at once.
 */
function meetsTargets(
  targets: readonly RoutineExerciseTarget[],
  session: WorkoutSession,
  exerciseNames: Readonly<Record<string, string>>,
): boolean {
  const available = countTargetSets(session, exerciseNames);
  const missing = targets.map((entry) => {
    const key = normalizeExerciseKey(entry.exerciseName);
    const taken = Math.min(entry.sets, available.get(key) ?? 0);
    available.set(key, (available.get(key) ?? 0) - taken);
    return entry.sets - taken;
  });
  return targets.every((entry, index) => {
    let deficit = missing[index] ?? 0;
    for (const alternative of entry.alternatives) {
      if (deficit === 0) {
        break;
      }
      const key = normalizeExerciseKey(alternative);
      const taken = Math.min(deficit, available.get(key) ?? 0);
      available.set(key, (available.get(key) ?? 0) - taken);
      deficit -= taken;
    }
    return deficit === 0;
  });
}

/** Seconds a block takes end to end: every interval is followed by its rest. */
function blockSeconds(block: TimedBlock): number {
  const work = block.intervals.reduce((total, interval) => total + interval.workSeconds, 0);
  return block.rounds * (work + block.intervals.length * block.restSeconds);
}

/** True when the session finished a timed set of the block: all its rounds, or its whole duration. */
function finishedBlock(block: TimedBlock, session: WorkoutSession): boolean {
  const name = normalizeExerciseKey(block.name);
  const total = blockSeconds(block);
  return session.exercises.some((exercise) =>
    exercise.timedSets.some(
      (set) =>
        set.blockName !== null &&
        normalizeExerciseKey(set.blockName) === name &&
        ((set.rounds !== null && set.rounds >= block.rounds) || set.durationSeconds >= total),
    ),
  );
}

/** The old rule: every exercise the routine lists has at least one set. */
function trainedEveryExercise(
  routine: SavedRoutine,
  session: WorkoutSession,
  exerciseNames: Readonly<Record<string, string>>,
): boolean {
  const trained = new Set<string>();
  for (const exercise of session.exercises) {
    const key = normalizedName(exercise.exerciseId, exerciseNames);
    if (exercise.sets.length > 0 && key !== null) {
      trained.add(key);
    }
  }
  return routine.exerciseNames.every((name) => trained.has(normalizeExerciseKey(name)));
}

/**
 * True when the session's routine still exists and the session did all it asks.
 *
 * A routine with targets asks for every target's sets (see `meetsTargets`), using
 * the session's effective targets (its overrides win over the routine's); one
 * without targets asks for one set per listed exercise. Either way, every timed
 * block of the routine must have been finished with the timer.
 */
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
  const strengthDone =
    routine.targets && routine.targets.length > 0
      ? meetsTargets(
          effectiveTargets(routine.targets, session.targetOverrides),
          session,
          exerciseNames,
        )
      : trainedEveryExercise(routine, session, exerciseNames);
  return (
    strengthDone && (routine.timedBlocks ?? []).every((block) => finishedBlock(block, session))
  );
}

export function buildWeekStreak(input: WeekStreakInput): WeekStreak {
  const { timeZone, exerciseNames } = input;
  const dates = weekDays(input.now, timeZone);
  const today = localDay(input.now, timeZone);
  const routinesById = new Map(input.routines.map((routine) => [routine.id, routine]));

  const attended = new Set<string>();
  const completed = new Set<string>();
  for (const session of input.sessions) {
    if (!hasWork(session)) {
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
