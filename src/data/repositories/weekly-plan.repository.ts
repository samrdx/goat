import type { Weekday, WeeklyPlan } from '@/domain/weekly-plan';

/**
 * The weekly plan: which routine Hoy proposes on each weekday (1 = Monday ...
 * 7 = Sunday). The routine id is stored as given and not checked against saved
 * routines: it may name a catalogue program, and consumers treat an id they
 * cannot find as "nothing planned".
 */
export interface WeeklyPlanRepository {
  /** Every planned weekday; weekdays with no routine are absent. */
  get(): Promise<WeeklyPlan>;
  /**
   * Plans `routineId` for `weekday`, replacing what was there. Rejects a weekday
   * outside 1-7 or a blank id with a Spanish error and changes nothing.
   */
  set(weekday: Weekday | number, routineId: string): Promise<void>;
  /** Removes the weekday's routine. A day with none is a no-op; a bad weekday rejects. */
  clear(weekday: Weekday | number): Promise<void>;
}
