import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { seedExercises } from '@/data/seed/exercises';
import type { SavedRoutine } from '@/domain/routine';
import { buildWeekStreak } from '@/domain/streak';
import { createTestDatabase } from './test-db';

async function withRepos() {
  const { db, sqlite } = await createTestDatabase();
  await seedExercises(db);
  return {
    sqlite,
    exercise: createExerciseRepository(db),
    session: createSessionRepository(db),
  };
}

describe('repeatSession keeps the routine', () => {
  it('copies the source routineId to the new open session and to every read path', async () => {
    const { exercise, session, sqlite } = await withRepos();
    const [press] = await exercise.searchByQuery('Press banca');
    if (!press) throw new Error('seed missing Press banca');
    const source = await session.startSession();
    await session.setRoutine(source.id, 'r1');
    const sourceExercise = await session.addExerciseToSession(source.id, press.id);
    await session.logSet({ sessionExerciseId: sourceExercise.id, weightKg: 80, reps: 8 });
    await session.completeSession(source.id);

    const repeated = await session.repeatSession(source.id);

    expect(repeated.routineId).toBe('r1');
    expect(repeated.finishedAt).toBeNull();
    await expect(session.getById(repeated.id)).resolves.toMatchObject({ routineId: 'r1' });
    await expect(session.getActiveSession()).resolves.toMatchObject({
      id: repeated.id,
      routineId: 'r1',
    });
    // The source keeps its own routine.
    await expect(session.getById(source.id)).resolves.toMatchObject({ routineId: 'r1' });
    sqlite.close();
  });

  it('leaves the new session without a routine when the source had none', async () => {
    const { exercise, session, sqlite } = await withRepos();
    const [press] = await exercise.searchByQuery('Press banca');
    if (!press) throw new Error('seed missing Press banca');
    const source = await session.startSession();
    const sourceExercise = await session.addExerciseToSession(source.id, press.id);
    await session.logSet({ sessionExerciseId: sourceExercise.id, weightKg: 80, reps: 8 });
    await session.completeSession(source.id);

    const repeated = await session.repeatSession(source.id);

    expect(repeated.routineId).toBeNull();
    await expect(session.getById(repeated.id)).resolves.toMatchObject({ routineId: null });
    sqlite.close();
  });

  it('completes the streak day after logging a set on every routine exercise of a repeat', async () => {
    const { exercise, session, sqlite } = await withRepos();
    const [press] = await exercise.searchByQuery('Press banca');
    const [row] = await exercise.searchByQuery('Remo con barra');
    if (!press || !row) throw new Error('seed missing exercises');
    const routine: SavedRoutine = {
      id: 'r1',
      name: 'Empuje y tirón',
      subtitle: '',
      exerciseNames: [press.name, row.name],
      level: 'beginner',
      goal: 'general',
      equipment: 'gym',
      createdAt: '2026-10-01T10:00:00.000Z',
    };
    const source = await session.startSession();
    await session.setRoutine(source.id, routine.id);
    await session.addExerciseToSession(source.id, press.id);
    await session.addExerciseToSession(source.id, row.id);
    await session.completeSession(source.id);

    const repeated = await session.repeatSession(source.id);
    for (const repeatedExercise of repeated.exercises) {
      await session.logSet({ sessionExerciseId: repeatedExercise.id, weightKg: 60, reps: 10 });
    }
    await session.completeSession(repeated.id);
    const finished = await session.getById(repeated.id);
    if (!finished) throw new Error('repeated session missing');

    const week = buildWeekStreak({
      now: finished.startedAt,
      timeZone: 'UTC',
      sessions: [finished],
      routines: [routine],
      exerciseNames: { [press.id]: press.name, [row.id]: row.name },
    });

    const today = week.days.find((day) => day.date === finished.startedAt.slice(0, 10));
    expect(today?.status).toBe('completed');
    sqlite.close();
  });
});
