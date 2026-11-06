import { sessionDurationMinutes } from '@/domain/session';
import type { WorkoutSession, WorkoutSet } from '@/domain/types';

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

export function setCountLabel(session: WorkoutSession): string {
  return countLabel(sessionSets(session).length, 'serie', 'series');
}
