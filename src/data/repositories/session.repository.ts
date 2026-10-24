import type { SessionExercise, WorkoutSession, WorkoutSet } from '@/domain/types';

export interface LogSetInput {
  sessionExerciseId: string;
  weightKg: number;
  reps: number;
  rir?: number | null;
  isWarmup?: boolean;
}

/** One active session at a time; the app resumes it after a kill. */
export interface SessionRepository {
  getActiveSession(): Promise<WorkoutSession | null>;
  startSession(): Promise<WorkoutSession>;
  addExerciseToSession(sessionId: string, exerciseId: string): Promise<SessionExercise>;
  removeExerciseFromSession(sessionExerciseId: string): Promise<void>;
  logSet(input: LogSetInput): Promise<WorkoutSet>;
  deleteSet(setId: string): Promise<void>;
  completeSession(sessionId: string): Promise<WorkoutSession>;
  listRecentSessions(limit: number): Promise<WorkoutSession[]>;
  /** Pre-fills the next set with what the lifter did last time. */
  getLastSetsForExercise(exerciseId: string, limit: number): Promise<WorkoutSet[]>;
}
