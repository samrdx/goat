/** Weekdays numbered like ISO 8601: 1 = Monday ... 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Weekday → routine id. A missing weekday means no routine is planned. */
export type WeeklyPlan = Partial<Record<Weekday, string>>;

export function isWeekday(value: unknown): value is Weekday {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 7;
}

/** The weekday of `date` in the device's local calendar. */
export function weekdayOf(date: Date): Weekday {
  const day = date.getDay();
  return (day === 0 ? 7 : day) as Weekday;
}

/** The routine planned for the local weekday of `date`, or null. */
export function routineIdForDate(date: Date, plan: WeeklyPlan): string | null {
  return plan[weekdayOf(date)] ?? null;
}
