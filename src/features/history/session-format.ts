import { sessionDurationMinutes } from '@/domain/session';
import type { TimedSet, WorkoutSession, WorkoutSet } from '@/domain/types';

export function sessionSets(session: WorkoutSession): WorkoutSet[] {
  return session.exercises.flatMap((exercise) => exercise.sets);
}

export function formatSessionDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
}

export function formatSessionDuration(session: WorkoutSession): string {
  if (!session.finishedAt) return 'en curso';
  const minutes = sessionDurationMinutes(session);
  if (minutes < 1) return '<1 min';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/** The time of day a session started, 24-hour, e.g. `18:05`. */
export function formatStartTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

export function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function exerciseCountLabel(session: WorkoutSession): string {
  return countLabel(session.exercises.length, 'ejercicio', 'ejercicios');
}

/** True when the session has at least one logged set, weighted or timed. */
export function sessionHasWork(session: WorkoutSession): boolean {
  return sessionSetCount(session) > 0;
}

/** Logged sets of a session, weighted and timed: what «N series» counts. */
export function sessionSetCount(session: WorkoutSession): number {
  return session.exercises.reduce(
    (total, exercise) => total + exercise.sets.length + exercise.timedSets.length,
    0,
  );
}

export function setCountLabel(session: WorkoutSession): string {
  return countLabel(sessionSetCount(session), 'serie', 'series');
}

/** `45 s` under a minute, `m:ss` from a minute on (`8:00`). */
export function formatTimedDuration(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  if (whole < 60) return `${whole} s`;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** `Finisher HIIT · 4 rondas · 8:00`, or `45 s` for a single effort. */
export function timedSetLabel(set: TimedSet): string {
  const parts: string[] = [];
  if (set.blockName) parts.push(set.blockName);
  if (set.rounds !== null) parts.push(countLabel(set.rounds, 'ronda', 'rondas'));
  parts.push(formatTimedDuration(set.durationSeconds));
  return parts.join(' · ');
}

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

/**
 * Elapsed time since `startedAt` relative to `nowMs`, for open-session rows.
 *
 * Uses `nowMs - startedAt` (never `formatSessionDuration`, which stops at the
 * last logged set). Future timestamps (clock skew) fall back to under 1 minute.
 */
export function formatElapsedSince(startedAt: string, nowMs: number = Date.now()): string {
  const startedMs = Date.parse(startedAt);
  if (Number.isNaN(startedMs)) return 'lleva menos de 1 min';
  const diffMs = nowMs - startedMs;
  if (diffMs < MS_PER_MINUTE) return 'lleva menos de 1 min';

  const totalMinutes = Math.floor(diffMs / MS_PER_MINUTE);
  if (totalMinutes < 60) return `lleva ${totalMinutes} min`;

  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) {
    const minutes = String(totalMinutes % 60).padStart(2, '0');
    return `lleva ${totalHours} h ${minutes} min`;
  }

  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return `lleva ${days} d ${hours} h`;
}

/** Spelled-out Spanish elapsed text for screen readers (`minutos`, `horas`, `días`). */
export function formatElapsedSinceAccessible(
  startedAt: string,
  nowMs: number = Date.now(),
): string {
  const startedMs = Date.parse(startedAt);
  if (Number.isNaN(startedMs)) return 'lleva menos de 1 minuto';
  const diffMs = nowMs - startedMs;
  if (diffMs < MS_PER_MINUTE) return 'lleva menos de 1 minuto';

  const totalMinutes = Math.floor(diffMs / MS_PER_MINUTE);
  if (totalMinutes < 60) return `lleva ${countLabel(totalMinutes, 'minuto', 'minutos')}`;

  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) {
    const hoursLabel = countLabel(totalHours, 'hora', 'horas');
    const minutes = totalMinutes % 60;
    return minutes === 0
      ? `lleva ${hoursLabel}`
      : `lleva ${hoursLabel} y ${countLabel(minutes, 'minuto', 'minutos')}`;
  }

  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const daysLabel = countLabel(days, 'día', 'días');
  return hours === 0
    ? `lleva ${daysLabel}`
    : `lleva ${daysLabel} y ${countLabel(hours, 'hora', 'horas')}`;
}

function localCalendarDayDiff(started: Date, now: Date): number {
  const startDay = Date.UTC(started.getFullYear(), started.getMonth(), started.getDate());
  const nowDay = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((nowDay - startDay) / MS_PER_DAY);
}

/**
 * Local start label in `es-AR` 24-hour clock:
 * - same calendar day: `Empezó 18:05`
 * - previous calendar day: `Empezó ayer 21:30`
 * - older (or future day): `Empezó 5 dic 21:30`
 */
export function formatStartedLabel(startedAt: string, nowMs: number = Date.now()): string {
  const started = new Date(startedAt);
  const time = formatStartTime(startedAt);
  const dayDiff = localCalendarDayDiff(started, new Date(nowMs));
  if (dayDiff === 0) return `Empezó ${time}`;
  if (dayDiff === 1) return `Empezó ayer ${time}`;
  const dayMonth = started.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
  return `Empezó ${dayMonth} ${time}`;
}

/** Milliseconds until the next minute boundary relative to `startedAt`, in `(0, 60_000]`. */
export function msUntilNextMinuteTick(startedAt: string, nowMs: number = Date.now()): number {
  const startedMs = Date.parse(startedAt);
  if (Number.isNaN(startedMs)) return MS_PER_MINUTE;
  const elapsedMs = nowMs - startedMs;
  const remainder = ((elapsedMs % MS_PER_MINUTE) + MS_PER_MINUTE) % MS_PER_MINUTE;
  return MS_PER_MINUTE - remainder;
}

/** `hace 2 días`: how long ago `iso` was, for the last-session hint in the start tray. */
export function formatTimeAgo(iso: string, nowMs: number = Date.now()): string {
  const thenMs = Date.parse(iso);
  if (Number.isNaN(thenMs)) return '';
  const diffMs = nowMs - thenMs;
  if (diffMs < MS_PER_MINUTE) return 'hace menos de 1 min';

  const minutes = Math.floor(diffMs / MS_PER_MINUTE);
  if (minutes < 60) return `hace ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;

  return `hace ${countLabel(Math.floor(diffMs / MS_PER_DAY), 'día', 'días')}`;
}
