import { asc, eq, sql } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { exercises } from '@/data/schema';
import type { Exercise, ExerciseKind, MuscleGroup } from '@/domain/types';
import type { ExerciseRepository } from './exercise.repository';

function newId(): string {
  return `ex_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function toExercise(row: typeof exercises.$inferSelect): Exercise {
  return {
    id: row.id,
    name: row.name,
    primaryMuscle: row.primaryMuscle as MuscleGroup,
    equipment: row.equipment as Exercise['equipment'],
    kind: row.kind === 'timed' ? 'timed' : 'strength',
    isCustom: row.isCustom,
    createdAt: row.createdAt,
  };
}

export function createExerciseRepository(db: Database): ExerciseRepository {
  return {
    async listAll() {
      const rows = await db.select().from(exercises).orderBy(asc(exercises.name));
      return rows.map(toExercise);
    },

    async searchByQuery(query) {
      const term = `%${query.trim()}%`;
      const rows = await db
        .select()
        .from(exercises)
        .where(sql`lower(${exercises.name}) LIKE lower(${term})`)
        .orderBy(asc(exercises.name));
      return rows.map(toExercise);
    },

    async listByMuscle(muscle) {
      const rows = await db
        .select()
        .from(exercises)
        .where(eq(exercises.primaryMuscle, muscle))
        .orderBy(asc(exercises.name));
      return rows.map(toExercise);
    },

    async getById(id) {
      const [row] = await db.select().from(exercises).where(eq(exercises.id, id)).limit(1);
      return row ? toExercise(row) : null;
    },

    async createCustom(input) {
      const row = {
        id: newId(),
        name: input.name.trim(),
        primaryMuscle: input.primaryMuscle,
        equipment: input.equipment,
        kind: (input.kind ?? 'strength') satisfies ExerciseKind,
        isCustom: true,
        createdAt: new Date().toISOString(),
      };
      await db.insert(exercises).values(row);
      return toExercise(row);
    },
  };
}
