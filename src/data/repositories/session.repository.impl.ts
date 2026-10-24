import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { exercises, sessionExercises, sessions, sets } from '@/data/schema';
import type { SessionExercise, WorkoutSession, WorkoutSet } from '@/domain/types';
import type { LogSetInput, SessionRepository } from './session.repository';

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

type SessionRow = typeof sessions.$inferSelect;

async function hydrateSets(db: Database, ids: string[]): Promise<WorkoutSet[]> {
  if (ids.length === 0) {
    return [];
  }
  const rows = await db.select().from(sets).where(inArray(sets.sessionExerciseId, ids));
  return rows.map((row) => ({
    id: row.id,
    sessionExerciseId: row.sessionExerciseId,
    setNumber: row.setNumber,
    weightKg: row.weightKg,
    reps: row.reps,
    rir: row.rir,
    isWarmup: row.isWarmup,
    completedAt: row.completedAt,
  }));
}

async function hydrateSession(db: Database, row: SessionRow): Promise<WorkoutSession> {
  const exerciseRows = await db
    .select()
    .from(sessionExercises)
    .where(eq(sessionExercises.sessionId, row.id))
    .orderBy(asc(sessionExercises.position));

  const allSets = await hydrateSets(
    db,
    exerciseRows.map((exercise) => exercise.id),
  );

  const byExercise = new Map<string, WorkoutSet[]>();
  for (const set of allSets) {
    const list = byExercise.get(set.sessionExerciseId) ?? [];
    list.push(set);
    byExercise.set(set.sessionExerciseId, list);
  }

  return {
    id: row.id,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    notes: row.notes,
    exercises: exerciseRows.map<SessionExercise>((exercise) => ({
      id: exercise.id,
      sessionId: exercise.sessionId,
      exerciseId: exercise.exerciseId,
      position: exercise.position,
      notes: exercise.notes,
      sets: (byExercise.get(exercise.id) ?? []).sort((a, b) => a.setNumber - b.setNumber),
    })),
  };
}

export function createSessionRepository(db: Database): SessionRepository {
  return {
    async getActiveSession() {
      const [row] = await db
        .select()
        .from(sessions)
        .where(isNull(sessions.finishedAt))
        .orderBy(desc(sessions.startedAt))
        .limit(1);
      return row ? hydrateSession(db, row) : null;
    },

    /**
     * Returns the session already in progress instead of starting a second one.
     *
     * An unfinished session is work the lifter already did; creating a new one
     * beside it would strand those sets with no way back.
     */
    async startSession() {
      const active = await this.getActiveSession();
      if (active) {
        return active;
      }
      const row: SessionRow = {
        id: newId('se'),
        startedAt: new Date().toISOString(),
        finishedAt: null,
        notes: null,
      };
      await db.insert(sessions).values(row);
      return hydrateSession(db, row);
    },

    async addExerciseToSession(sessionId, exerciseId) {
      const existing = await db
        .select()
        .from(sessionExercises)
        .where(eq(sessionExercises.sessionId, sessionId));
      const row = {
        id: newId('sx'),
        sessionId,
        exerciseId,
        position: existing.length + 1,
        notes: null,
      };
      await db.insert(sessionExercises).values(row);

      const [exercise] = await db
        .select()
        .from(exercises)
        .where(eq(exercises.id, exerciseId))
        .limit(1);
      if (!exercise) {
        throw new Error(`Unknown exercise: ${exerciseId}`);
      }
      return { ...row, sets: [] };
    },

    async removeExerciseFromSession(sessionExerciseId) {
      await db.delete(sessionExercises).where(eq(sessionExercises.id, sessionExerciseId));
    },

    async logSet(input: LogSetInput) {
      const existing = await db
        .select({ id: sets.id })
        .from(sets)
        .where(eq(sets.sessionExerciseId, input.sessionExerciseId));
      const row = {
        id: newId('st'),
        sessionExerciseId: input.sessionExerciseId,
        setNumber: existing.length + 1,
        weightKg: input.weightKg,
        reps: input.reps,
        rir: input.rir ?? null,
        isWarmup: input.isWarmup ?? false,
        completedAt: new Date().toISOString(),
      };
      await db.insert(sets).values(row);
      return row;
    },

    async deleteSet(setId) {
      await db.delete(sets).where(eq(sets.id, setId));
    },

    async completeSession(sessionId) {
      const finishedAt = new Date().toISOString();
      await db.update(sessions).set({ finishedAt }).where(eq(sessions.id, sessionId));
      const [row] = await db.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1);
      if (!row) {
        throw new Error(`Unknown session: ${sessionId}`);
      }
      return hydrateSession(db, row);
    },

    async listRecentSessions(limit) {
      const rows = await db.select().from(sessions).orderBy(desc(sessions.startedAt)).limit(limit);
      return Promise.all(rows.map((row) => hydrateSession(db, row)));
    },

    async getLastSetsForExercise(exerciseId, limit) {
      const rows = await db
        .select({
          id: sets.id,
          sessionExerciseId: sets.sessionExerciseId,
          setNumber: sets.setNumber,
          weightKg: sets.weightKg,
          reps: sets.reps,
          rir: sets.rir,
          isWarmup: sets.isWarmup,
          completedAt: sets.completedAt,
        })
        .from(sets)
        .innerJoin(sessionExercises, eq(sets.sessionExerciseId, sessionExercises.id))
        .where(and(eq(sessionExercises.exerciseId, exerciseId), sql`${sets.isWarmup} = 0`))
        .orderBy(desc(sets.completedAt))
        .limit(limit);
      return rows;
    },
  };
}
