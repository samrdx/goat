import type { WorkoutSession } from '@/domain/types';

/**
 * A session with no logged set for this long is abandoned, not in progress.
 *
 * Twelve hours covers a genuinely long gym day and still closes the case that
 * actually pollutes the history: a session left open overnight, resumed by
 * mistake, and then closed days later.
 */
export const ABANDONED_SESSION_IDLE_HOURS = 12;

const HOUR_MS = 3_600_000;

/**
 * The moment the lifter actually stopped working: the last set she logged, or
 * the start of the session when nothing was logged.
 *
 * Tapping "Terminar" is not that moment. A session closed four days later still
 * ended when the last set landed, and the duration has to say so.
 */
export function sessionActivityAt(session: WorkoutSession): string {
  let latest = session.startedAt;
  let latestMs = Date.parse(session.startedAt);

  for (const exercise of session.exercises) {
    for (const set of [...exercise.sets, ...exercise.timedSets]) {
      const ms = Date.parse(set.completedAt);
      if (Number.isFinite(ms) && ms > latestMs) {
        latestMs = ms;
        latest = set.completedAt;
      }
    }
  }

  return latest;
}

/** Working time, from the first tap to the last logged set. Never negative. */
export function sessionDurationMinutes(session: WorkoutSession): number {
  const start = Date.parse(session.startedAt);
  const end = Date.parse(sessionActivityAt(session));
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return 0;
  }
  return Math.max(0, Math.round((end - start) / 60_000));
}

/** True when nothing has happened for `idleHours` or more. */
export function isIdleBeyond(
  lastActivityIso: string,
  nowMs: number,
  idleHours: number = ABANDONED_SESSION_IDLE_HOURS,
): boolean {
  const lastActivity = Date.parse(lastActivityIso);
  if (!Number.isFinite(lastActivity)) {
    return false;
  }
  return nowMs - lastActivity >= idleHours * HOUR_MS;
}

/** True when this open session has been idle long enough to be abandoned. */
export function isSessionAbandoned(
  session: WorkoutSession,
  nowMs: number,
  idleHours: number = ABANDONED_SESSION_IDLE_HOURS,
): boolean {
  return isIdleBeyond(sessionActivityAt(session), nowMs, idleHours);
}
