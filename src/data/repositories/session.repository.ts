import type { SessionExercise, WorkoutSession, WorkoutSet } from '@/domain/types';

export interface LogSetInput {
  sessionExerciseId: string;
  weightKg: number;
  reps: number;
  rir?: number | null;
  isWarmup?: boolean;
}

/** What `closeAbandonedSessions` did, so the caller can report or ignore it. */
export interface AbandonedSessionsReport {
  /** Sessions closed at their last logged set. Their sets are untouched. */
  closed: string[];
  /** Sessions with nothing logged, removed instead of entering the history. */
  discarded: string[];
}

/** One active session at a time; the app resumes it after a kill. */
export interface SessionRepository {
  getActiveSession(): Promise<WorkoutSession | null>;
  /**
   * Closes sessions left open for `idleHours` or more, at the moment of their
   * last logged set. A session with no set at all is removed: there is nothing
   * to keep and an empty row would only show up as a zero-set entry.
   */
  closeAbandonedSessions(idleHours: number): Promise<AbandonedSessionsReport>;
  startSession(): Promise<WorkoutSession>;
  addExerciseToSession(sessionId: string, exerciseId: string): Promise<SessionExercise>;
  removeExerciseFromSession(sessionExerciseId: string): Promise<void>;
  logSet(input: LogSetInput): Promise<WorkoutSet>;
  deleteSet(setId: string): Promise<void>;
  completeSession(sessionId: string): Promise<WorkoutSession>;
  listRecentSessions(limit: number): Promise<WorkoutSession[]>;
  /** Pre-fills the next set with what the lifter did last time. */
  getLastSetsForExercise(exerciseId: string, limit: number): Promise<WorkoutSet[]>;
  /** Starts a new session cloned from a finished one; exercises only, no sets. */
  repeatSession(sourceSessionId: string): Promise<WorkoutSession>;
  /** Corrects a set of the active session without touching its number or timestamp. */
  updateSet(
    setId: string,
    patch: { weightKg?: number; reps?: number; isWarmup?: boolean },
  ): Promise<WorkoutSet>;
}
