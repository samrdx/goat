/**
 * Key-value preferences stored in the existing `settings` table.
 * `pi` implements this against SQLite; the UI never sees a query builder.
 */
export interface SettingsRepository {
  /** Default rest between sets. Falls back to 90 when nothing is stored. */
  getDefaultRestSeconds(): Promise<number>;
  /** Persists the rest duration, normalized to the 15 second grid. */
  setDefaultRestSeconds(seconds: number): Promise<void>;
}
