export const DEFAULT_REST_SECONDS = 90;
export const MIN_REST_SECONDS = 15;
export const MAX_REST_SECONDS = 300;
export const REST_STEP_SECONDS = 15;

/**
 * Rest duration is stored and rendered on a 15 second grid between 15 and 300.
 * Anything else is snapped and clamped, so a stepper and a restored backup can
 * never disagree about what the timer will do.
 */
export function normalizeRestSeconds(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_REST_SECONDS;
  }

  const snapped = Math.round(value / REST_STEP_SECONDS) * REST_STEP_SECONDS;
  return Math.min(MAX_REST_SECONDS, Math.max(MIN_REST_SECONDS, snapped));
}

/**
 * Reads the raw `settings.value` string. A missing, empty or non-numeric row is
 * the default, never an error: the workout must open even with a corrupt row.
 */
export function parseStoredRestSeconds(raw: string | null | undefined): number {
  if (raw === null || raw === undefined || raw.trim() === '') {
    return DEFAULT_REST_SECONDS;
  }

  const parsed = Number(raw.trim());
  if (!Number.isFinite(parsed)) {
    return DEFAULT_REST_SECONDS;
  }

  return normalizeRestSeconds(parsed);
}
