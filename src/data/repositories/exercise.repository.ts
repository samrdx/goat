import type { Exercise, ExerciseKind, MuscleGroup } from '@/domain/types';

/**
 * Read-only and custom-exercise surface.
 * `pi` implements this against SQLite; the UI never sees a query builder.
 */
export interface ExerciseRepository {
  listAll(): Promise<Exercise[]>;
  searchByQuery(query: string): Promise<Exercise[]>;
  listByMuscle(muscle: MuscleGroup): Promise<Exercise[]>;
  getById(id: string): Promise<Exercise | null>;
  createCustom(input: {
    name: string;
    primaryMuscle: MuscleGroup;
    equipment: Exercise['equipment'];
    /** Defaults to `strength`. */
    kind?: ExerciseKind;
  }): Promise<Exercise>;
}
