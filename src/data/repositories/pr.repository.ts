import type { PersonalRecord } from '@/domain/types';

export interface PrRepository {
  listByExercise(exerciseId: string): Promise<PersonalRecord[]>;
  listRecent(limit: number): Promise<PersonalRecord[]>;
  /** Recomputes materialized PRs after a session is closed. */
  recomputeForSession(sessionId: string): Promise<PersonalRecord[]>;
}
