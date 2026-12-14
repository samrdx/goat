import { normalizeExerciseKey } from './exercise-name';

/**
 * A routine the lifter saved for later use.
 *
 * It is domain data, not a feature detail: the explorer, the workout screen and
 * the future backup importer all speak this shape. `exerciseNames` is an ordered
 * list of catalogue names, exactly as the program catalogue writes them; the
 * matching rules live in `applyRoutineToActiveSession`.
 */
export type RoutineLevel = 'beginner' | 'intermediate' | 'advanced';
export type RoutineGoal = 'hypertrophy' | 'strength' | 'general';
export type RoutineEquipment = 'gym' | 'dumbbell' | 'bodyweight';

/**
 * What a routine asks of one exercise: how many sets and either a reps range or
 * seconds per set (exactly one of `reps` / `seconds` is set).
 */
export interface RoutineExerciseTarget {
  exerciseName: string;
  /** Number of target sets. */
  sets: number;
  /** Reps range per set, or null for a timed target. */
  reps: { min: number; max: number } | null;
  /** Seconds per set for a timed target such as a plank, or null. */
  seconds: number | null;
  /** The target is per leg ("por pierna"). */
  perLeg: boolean;
  /** Entries of a routine sharing the same key form one superset; null when alone. */
  supersetGroup: string | null;
  /** Other exercise names that may stand in for this one; they count for it. */
  alternatives: string[];
}

/** One work interval of a timed block. */
export interface TimedInterval {
  exerciseName: string;
  workSeconds: number;
}

/**
 * A block run with the interval timer (HIIT, treadmill sprints): `rounds` passes
 * over the ordered `intervals`, with `restSeconds` between intervals and between
 * rounds (0 for none).
 */
export interface TimedBlock {
  name: string;
  rounds: number;
  intervals: TimedInterval[];
  restSeconds: number;
}

export interface SavedRoutine {
  id: string;
  name: string;
  subtitle: string;
  /**
   * Ordered catalogue names. Stored as given (it is not derived from `targets`):
   * the program author lists there what `applyRoutineToActiveSession` adds.
   */
  exerciseNames: string[];
  level: RoutineLevel;
  goal: RoutineGoal;
  equipment: RoutineEquipment;
  createdAt: string;
  /**
   * Per-exercise targets, in routine order. Absent (never an empty array) for a
   * routine without targets, including every row saved before they existed.
   */
  targets?: RoutineExerciseTarget[];
  /** Timed blocks, absent when the routine has none, like `targets`. */
  timedBlocks?: TimedBlock[];
}

const MAX_TARGET_SETS = 50;
const MAX_REPS = 1000;
const MAX_SECONDS = 86_400;
const MAX_ROUNDS = 999;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIntBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function isNonBlank(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isValidRoutineTarget(value: unknown): value is RoutineExerciseTarget {
  if (!isRecord(value)) return false;
  const { exerciseName, sets, reps, seconds, perLeg, supersetGroup, alternatives } = value;
  if (!isNonBlank(exerciseName) || !isIntBetween(sets, 1, MAX_TARGET_SETS)) return false;
  if (typeof perLeg !== 'boolean') return false;
  if (supersetGroup !== null && !isNonBlank(supersetGroup)) return false;
  if (!Array.isArray(alternatives) || !alternatives.every(isNonBlank)) return false;

  const hasReps = reps !== null;
  const hasSeconds = seconds !== null;
  if (hasReps === hasSeconds) return false;
  if (hasSeconds) return isIntBetween(seconds, 1, MAX_SECONDS);
  return (
    isRecord(reps) &&
    isIntBetween(reps.min, 1, MAX_REPS) &&
    isIntBetween(reps.max, 1, MAX_REPS) &&
    reps.min <= reps.max
  );
}

export function isValidTimedBlock(value: unknown): value is TimedBlock {
  if (!isRecord(value)) return false;
  const { name, rounds, intervals, restSeconds } = value;
  return (
    isNonBlank(name) &&
    isIntBetween(rounds, 1, MAX_ROUNDS) &&
    isIntBetween(restSeconds, 0, MAX_SECONDS) &&
    Array.isArray(intervals) &&
    intervals.length > 0 &&
    intervals.every(
      (interval) =>
        isRecord(interval) &&
        isNonBlank(interval.exerciseName) &&
        isIntBetween(interval.workSeconds, 1, MAX_SECONDS),
    )
  );
}

function decodeList<T>(raw: string | null, isValid: (value: unknown) => value is T): T[] | null {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every(isValid) ? parsed : null;
  } catch {
    return null;
  }
}

/** Reads a stored targets cell: null cell is no targets; corrupt or invalid content is `null`. */
export function decodeRoutineTargets(raw: string | null): RoutineExerciseTarget[] | null {
  return decodeList(raw, isValidRoutineTarget);
}

/** Reads a stored timed blocks cell, with the same rules as `decodeRoutineTargets`. */
export function decodeTimedBlocks(raw: string | null): TimedBlock[] | null {
  return decodeList(raw, isValidTimedBlock);
}

/**
 * Targets a session replaces for itself, keyed by exercise name. An override has
 * the shape of a routine target and wins over it for that session only.
 */
export type TargetOverrides = Record<string, RoutineExerciseTarget>;

/**
 * Reads a stored overrides cell. A null cell is no overrides; corrupt content,
 * an invalid target, or a key that is not its target's exercise name is `null`.
 */
export function decodeTargetOverrides(raw: string | null): TargetOverrides | null {
  if (raw === null) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    const entries = Object.entries(parsed);
    return entries.every(
      ([name, value]) => isValidRoutineTarget(value) && value.exerciseName === name,
    )
      ? (parsed as TargetOverrides)
      : null;
  } catch {
    return null;
  }
}

/**
 * The targets a session is measured against: each routine target, replaced
 * whole by the session's override for the same exercise (matched by normalized
 * name) when there is one. Order and unlisted overrides are not touched.
 */
export function effectiveTargets(
  targets: readonly RoutineExerciseTarget[],
  overrides: Readonly<TargetOverrides>,
): RoutineExerciseTarget[] {
  const byKey = new Map(
    Object.values(overrides).map((entry) => [normalizeExerciseKey(entry.exerciseName), entry]),
  );
  return targets.map((entry) => byKey.get(normalizeExerciseKey(entry.exerciseName)) ?? entry);
}
