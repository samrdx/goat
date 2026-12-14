/**
 * Frozen domain contracts shared by every Goat worktree.
 *
 * `pi` implements these against SQLite + Drizzle; `antigravity` consumes them
 * through the repository interfaces. Do not import `expo-sqlite` from here.
 */

import type { TargetOverrides } from './routine';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core'
  | 'forearms';

export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'other';

/**
 * How an exercise is measured: `strength` is weight × reps; `timed` is a
 * duration (treadmill, plank, HIIT movements) logged as timed sets.
 */
export type ExerciseKind = 'strength' | 'timed';

export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: MuscleGroup;
  equipment: Equipment;
  /** Absent means `strength`; repositories always fill it in. */
  kind?: ExerciseKind;
  isCustom: boolean;
  createdAt: string;
}

export interface WorkoutSet {
  id: string;
  sessionExerciseId: string;
  setNumber: number;
  /** Always kilograms. Display conversion happens in the UI layer only. */
  weightKg: number;
  reps: number;
  /** Reps in reserve, when the lifter logged it. */
  rir: number | null;
  isWarmup: boolean;
  completedAt: string;
}

/**
 * A set measured in time (treadmill, plank, HIIT block) instead of weight and
 * reps. It lives beside `WorkoutSet`, never inside it, so personal records,
 * volume and last-set suggestions can only ever see weighted sets.
 */
export interface TimedSet {
  id: string;
  sessionExerciseId: string;
  setNumber: number;
  /** Whole seconds, at least 1. */
  durationSeconds: number;
  /** Rounds done in the timer, or null when it was a single effort. */
  rounds: number | null;
  /** The routine's timed block this set finished, or null. */
  blockName: string | null;
  completedAt: string;
}

export interface SessionExercise {
  id: string;
  sessionId: string;
  exerciseId: string;
  position: number;
  notes: string | null;
  sets: WorkoutSet[];
  /** Timed sets of this exercise, in the order logged; empty when none. */
  timedSets: TimedSet[];
}

export interface WorkoutSession {
  id: string;
  /** The lifter's own label, or null for the date-based fallback. */
  name: string | null;
  startedAt: string;
  finishedAt: string | null;
  notes: string | null;
  /** The routine last applied to the session; null when none, or for sessions that predate the link. */
  routineId: string | null;
  /**
   * Targets this session replaces for itself, by exercise name; empty when none.
   * They win over the routine's targets for this session only.
   */
  targetOverrides: TargetOverrides;
  exercises: SessionExercise[];
}

export type PersonalRecordKind = 'max_weight' | 'max_reps_at_weight' | 'best_1rm_estimate';

export interface PersonalRecord {
  id: string;
  exerciseId: string;
  kind: PersonalRecordKind;
  value: number;
  setId: string;
  achievedAt: string;
}

export interface AppSettings {
  /** Base unit is always kg; this only drives formatting. */
  displayUnit: 'kg';
  restSeconds: number;
  keepAwakeDuringWorkout: boolean;
}
