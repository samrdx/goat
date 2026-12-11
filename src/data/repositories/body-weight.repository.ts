import type { BodyWeight } from '@/domain/body-weight';

/**
 * Body weight, one value per day. `pi` implements this against SQLite; the UI
 * never sees a query builder. Days are `YYYY-MM-DD` in the lifter's local
 * calendar; weights are kilograms.
 */
export interface BodyWeightRepository {
  /**
   * Stores the weight for `day`, replacing any value already there. Rejects a
   * malformed day or a weight outside 20–400 kg with a Spanish error and
   * changes nothing.
   */
  record(day: string, weightKg: number): Promise<BodyWeight>;
  /** Inclusive range, oldest first. */
  listBetween(fromDay: string, toDay: string): Promise<BodyWeight[]>;
  /** The most recent day with a value, or null. */
  latest(): Promise<BodyWeight | null>;
  /** Deletes the day's value. A missing day is a no-op. */
  remove(day: string): Promise<void>;
}
