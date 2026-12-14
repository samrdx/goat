import { normalizeExerciseKey } from '@/domain/exercise-name';
import type { RoutineExerciseTarget, SavedRoutine, TimedBlock } from '@/domain/routine';
import type { SessionExercise, TimedSet, WorkoutSession } from '@/domain/types';

/**
 * What a routine asks of a session, read for display: which session exercise
 * fills which target, what is still missing, whether a timed block is done.
 * The completion rule itself lives in `@/domain/streak`; these helpers only
 * mirror it so the screen can show what the streak will ask for.
 */

/** «6–8 reps», «15 reps», «45 s», with «por pierna» when it is per leg. */
export function formatTarget(target: RoutineExerciseTarget): string {
  if (target.seconds !== null) return `${target.seconds} s`;
  const { min, max } = target.reps ?? { min: 0, max: 0 };
  const reps = min === max ? `${min} reps` : `${min}–${max} reps`;
  return target.perLeg ? `${reps} por pierna` : reps;
}

export interface TargetMatch {
  target: RoutineExerciseTarget;
  /** Position of the target in the routine. */
  index: number;
  /** The session exercise is one of the target's alternatives, not the exercise itself. */
  viaAlternative: boolean;
}

/**
 * Binds session exercises to the routine's targets, keyed by session exercise
 * id. Each target takes one exercise: the one with its own name first, then one
 * of its alternatives, so an alternative never steals another target's exercise.
 */
export function matchTargets(
  targets: readonly RoutineExerciseTarget[],
  exercises: readonly SessionExercise[],
  names: Readonly<Record<string, string>>,
): Map<string, TargetMatch> {
  const keyOf = (exercise: SessionExercise) =>
    normalizeExerciseKey(names[exercise.exerciseId] ?? '');
  const matches = new Map<string, TargetMatch>();

  targets.forEach((target, index) => {
    const own = normalizeExerciseKey(target.exerciseName);
    const found = exercises.find(
      (exercise) => !matches.has(exercise.id) && keyOf(exercise) === own,
    );
    if (found) matches.set(found.id, { target, index, viaAlternative: false });
  });

  const claimed = new Set([...matches.values()].map((match) => match.index));
  targets.forEach((target, index) => {
    if (claimed.has(index)) return;
    const alternatives = new Set(target.alternatives.map(normalizeExerciseKey));
    const found = exercises.find(
      (exercise) => !matches.has(exercise.id) && alternatives.has(keyOf(exercise)),
    );
    if (found) matches.set(found.id, { target, index, viaAlternative: true });
  });

  return matches;
}

/** Normalized names of the exercises the timed blocks run through. */
export function blockExerciseNames(blocks: readonly TimedBlock[]): Set<string> {
  return new Set(
    blocks.flatMap((block) =>
      block.intervals.map((interval) => normalizeExerciseKey(interval.exerciseName)),
    ),
  );
}

/** URL-safe key of a block, for test ids: `Finisher HIIT` → `finisher-hiit`. */
export function blockSlug(block: TimedBlock): string {
  return normalizeExerciseKey(block.name).replace(/\s+/g, '-');
}

/** `4 rondas · 40 s / 20 s`, with the number of exercises when the block has several. */
export function blockSummary(block: TimedBlock): string {
  const parts = [block.rounds === 1 ? '1 ronda' : `${block.rounds} rondas`];
  if (block.intervals.length > 1) parts.push(`${block.intervals.length} ejercicios`);
  const works = new Set(block.intervals.map((interval) => interval.workSeconds));
  const work = works.size === 1 ? `${[...works][0]} s` : 'tiempos distintos';
  parts.push(block.restSeconds > 0 ? `${work} / ${block.restSeconds} s` : work);
  return parts.join(' · ');
}

/** Seconds a block takes end to end: every interval is followed by its rest. */
export function blockSeconds(block: TimedBlock): number {
  const work = block.intervals.reduce((total, interval) => total + interval.workSeconds, 0);
  return block.rounds * (work + block.intervals.length * block.restSeconds);
}

/** The timed set that finished `block` (all its rounds, or its whole duration), or null. */
export function findFinishedBlockSet(
  block: TimedBlock,
  exercises: readonly SessionExercise[],
): TimedSet | null {
  const name = normalizeExerciseKey(block.name);
  const total = blockSeconds(block);
  for (const exercise of exercises) {
    for (const set of exercise.timedSets) {
      if (
        set.blockName !== null &&
        normalizeExerciseKey(set.blockName) === name &&
        ((set.rounds !== null && set.rounds >= block.rounds) || set.durationSeconds >= total)
      ) {
        return set;
      }
    }
  }
  return null;
}

/** Sets that count toward a target: working sets, plus timed sets outside a block. */
export function loggedTargetSets(exercise: SessionExercise): number {
  return (
    exercise.sets.filter((set) => !set.isWarmup).length +
    exercise.timedSets.filter((set) => set.blockName === null).length
  );
}

function missingLabel(name: string, missing: number): string {
  return missing === 1 ? `${name} (falta 1 serie)` : `${name} (faltan ${missing} series)`;
}

/**
 * What the routine still asks for, for the «Terminar» warning: each target with
 * the sets it lacks, then every timed block not finished with the timer. Empty
 * for a routine without targets and blocks.
 */
export function missingPlanItems(
  routine: SavedRoutine,
  session: WorkoutSession,
  names: Readonly<Record<string, string>>,
): string[] {
  const missing: string[] = [];
  const targets = routine.targets ?? [];
  const matches = matchTargets(targets, session.exercises, names);
  const byIndex = new Map<number, SessionExercise>();
  for (const exercise of session.exercises) {
    const match = matches.get(exercise.id);
    if (match) byIndex.set(match.index, exercise);
  }

  targets.forEach((target, index) => {
    const exercise = byIndex.get(index);
    const left = target.sets - (exercise ? loggedTargetSets(exercise) : 0);
    if (left > 0) missing.push(missingLabel(target.exerciseName, left));
  });

  for (const block of routine.timedBlocks ?? []) {
    if (findFinishedBlockSet(block, session.exercises) === null) {
      missing.push(`${block.name} (temporizador)`);
    }
  }
  return missing;
}
