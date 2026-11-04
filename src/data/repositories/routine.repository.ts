import type { SavedRoutine } from '@/domain/routine';

/**
 * Routines the lifter saved. `pi` implements this against SQLite; the UI never
 * sees a query builder.
 *
 * Saving is permanent: a routine that survives only until the app is killed is
 * a lie in the interface, which is why this is a repository and not module state.
 */
export interface RoutineRepository {
  /** Newest first. */
  list(): Promise<SavedRoutine[]>;
  /** Upserts by id and returns the stored row. */
  save(routine: SavedRoutine): Promise<SavedRoutine>;
  /** Deletes by id. Missing ids are not an error. */
  remove(id: string): Promise<void>;
}
