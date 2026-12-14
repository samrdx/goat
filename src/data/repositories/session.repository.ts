import type { RoutineExerciseTarget } from '@/domain/routine';
import type { SessionExercise, TimedSet, WorkoutSession, WorkoutSet } from '@/domain/types';

export interface LogSetInput {
  sessionExerciseId: string;
  weightKg: number;
  reps: number;
  rir?: number | null;
  isWarmup?: boolean;
}

export interface LogTimedSetInput {
  sessionExerciseId: string;
  /** Whole seconds, at least 1. */
  durationSeconds: number;
  /** Rounds done in the timer, at least 1; omitted or null for a single effort. */
  rounds?: number | null;
  /** The routine's timed block this set finished. */
  blockName?: string | null;
}

/** What `closeAbandonedSessions` did, so the caller can report or ignore it. */
export interface AbandonedSessionsReport {
  /** Sessions closed at their last logged set. Their sets are untouched. */
  closed: string[];
  /** Sessions with nothing logged, removed instead of entering the history. */
  discarded: string[];
}

/** What `deleteSession` did; `false` means the id matched no session. */
export interface DeleteSessionResult {
  deleted: boolean;
}

/**
 * Several sessions may be open at once; each one is resumed by id after a kill.
 */
export interface SessionRepository {
  /** The newest open session, or `null` when none is open. */
  getActiveSession(): Promise<WorkoutSession | null>;
  /** Any session, open or finished, hydrated; `null` for an unknown id. */
  getById(sessionId: string): Promise<WorkoutSession | null>;
  /** Open sessions only, newest first, at most `limit`. */
  listOpenSessions(limit: number): Promise<WorkoutSession[]>;
  /**
   * Finished sessions with at least one logged set, newest first, at most
   * `limit`. Sessions finished with no sets are skipped before the limit.
   */
  listFinishedSessions(limit: number): Promise<WorkoutSession[]>;
  /** How many sessions are open, without reading them. */
  countOpenSessions(): Promise<number>;
  /**
   * Removes a session with its exercises and sets, and rebuilds the personal
   * records of the exercises it touched in the same transaction.
   */
  deleteSession(sessionId: string): Promise<DeleteSessionResult>;
  /**
   * Closes sessions left open for `idleHours` or more, at the moment of their
   * last logged set. A session with no set at all is removed: there is nothing
   * to keep and an empty row would only show up as a zero-set entry.
   */
  closeAbandonedSessions(idleHours: number): Promise<AbandonedSessionsReport>;
  /** Always opens a new session, even while others are open. */
  startSession(): Promise<WorkoutSession>;
  addExerciseToSession(sessionId: string, exerciseId: string): Promise<SessionExercise>;
  removeExerciseFromSession(sessionExerciseId: string): Promise<void>;
  logSet(input: LogSetInput): Promise<WorkoutSet>;
  deleteSet(setId: string): Promise<void>;
  /**
   * Logs a timed set (treadmill, plank, HIIT block) with no weight or reps. It is
   * numbered after the exercise's earlier timed sets and never reaches volume or
   * personal records. Rejects a non-integer or non-positive duration or rounds,
   * or an unknown session exercise, with an error and stores nothing.
   */
  logTimedSet(input: LogTimedSetInput): Promise<TimedSet>;
  /** Removes a timed set. A missing id is not an error. */
  removeTimedSet(timedSetId: string): Promise<void>;
  completeSession(sessionId: string): Promise<WorkoutSession>;
  /** Sessions (open or finished) with at least one logged set, newest first, at most `limit`. */
  listRecentSessions(limit: number): Promise<WorkoutSession[]>;
  /** Pins a lifter note to one exercise of a session; blank clears it. */
  setSessionExerciseNote(sessionExerciseId: string, note: string): Promise<void>;
  /** Pre-fills the next set with what the lifter did last time. */
  getLastSetsForExercise(exerciseId: string, limit: number): Promise<WorkoutSet[]>;
  /** Opens a new session cloned from a finished one; exercises only, no sets. */
  repeatSession(sourceSessionId: string): Promise<WorkoutSession>;
  /**
   * Stores the routine applied to a session; the last one applied wins and
   * `null` clears it. An unknown session id rejects and changes nothing.
   */
  setRoutine(sessionId: string, routineId: string | null): Promise<void>;
  /**
   * Sets, or with `null` clears, the session's target for one exercise. It wins
   * over the routine's target for this session only and is what «Completa» is
   * measured against. The target is validated like a routine target and must
   * name the same exercise; an invalid one or an unknown session rejects and
   * changes nothing. Overrides are matched by normalized name.
   */
  setTargetOverride(
    sessionId: string,
    exerciseName: string,
    target: RoutineExerciseTarget | null,
  ): Promise<void>;
  /**
   * Sessions of any state with `fromIso <= startedAt < toIso`, hydrated,
   * oldest first. Bounds are ISO-8601 UTC strings, compared as text.
   */
  listSessionsStartedBetween(fromIso: string, toIso: string): Promise<WorkoutSession[]>;
  /** Renames a session; a blank string clears the name back to the date fallback. */
  renameSession(sessionId: string, name: string): Promise<void>;
  /** Corrects a set of any open session without touching its number or timestamp. */
  updateSet(
    setId: string,
    patch: { weightKg?: number; reps?: number; isWarmup?: boolean },
  ): Promise<WorkoutSet>;
}
