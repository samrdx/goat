/**
 * Body weight: one value per day, in kilograms like every other weight in the app.
 * Pure rules only; the repository applies them before touching SQLite.
 */

export interface BodyWeight {
  id: string;
  /** `YYYY-MM-DD` in the lifter's local calendar. */
  day: string;
  /** Always kilograms. */
  weightKg: number;
  /** ISO-8601 UTC instant the value was last recorded. */
  recordedAt: string;
}

export const MIN_BODY_WEIGHT_KG = 20;
export const MAX_BODY_WEIGHT_KG = 400;

/** True for a real calendar day written as `YYYY-MM-DD`; `2026-02-30` is not one. */
export function isValidDay(day: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return false;
  const [year, month, date] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const parsed = new Date(Date.UTC(year, month - 1, date));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === date
  );
}

export function isValidBodyWeightKg(weightKg: number): boolean {
  return (
    Number.isFinite(weightKg) && weightKg >= MIN_BODY_WEIGHT_KG && weightKg <= MAX_BODY_WEIGHT_KG
  );
}
