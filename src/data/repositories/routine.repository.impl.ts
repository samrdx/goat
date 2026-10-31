import { desc, eq } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { savedRoutines } from '@/data/schema';
import type { RoutineEquipment, RoutineGoal, RoutineLevel, SavedRoutine } from '@/domain/routine';
import type { RoutineRepository } from './routine.repository';

/**
 * Reads the JSON exercise list. A corrupt cell degrades to an empty routine
 * instead of throwing, so one bad row cannot hide every other saved routine.
 */
function decodeExerciseNames(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((name) => typeof name === 'string') ? parsed : [];
  } catch {
    return [];
  }
}

function toSavedRoutine(row: typeof savedRoutines.$inferSelect): SavedRoutine {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle,
    exerciseNames: decodeExerciseNames(row.exerciseNames),
    level: row.level as RoutineLevel,
    goal: row.goal as RoutineGoal,
    equipment: row.equipment as RoutineEquipment,
    createdAt: row.createdAt,
  };
}

export function createRoutineRepository(db: Database): RoutineRepository {
  return {
    async list() {
      // `id` breaks ties so two routines saved in the same millisecond keep a stable order.
      const rows = await db
        .select()
        .from(savedRoutines)
        .orderBy(desc(savedRoutines.createdAt), desc(savedRoutines.id));
      return rows.map(toSavedRoutine);
    },

    async save(routine) {
      const row = {
        id: routine.id,
        name: routine.name,
        subtitle: routine.subtitle,
        level: routine.level,
        goal: routine.goal,
        equipment: routine.equipment,
        exerciseNames: JSON.stringify(routine.exerciseNames),
        createdAt: routine.createdAt,
      };
      const { id: _id, ...changes } = row;

      await db
        .insert(savedRoutines)
        .values(row)
        .onConflictDoUpdate({ target: savedRoutines.id, set: changes });

      const [stored] = await db
        .select()
        .from(savedRoutines)
        .where(eq(savedRoutines.id, routine.id))
        .limit(1);
      if (!stored) {
        throw new Error(`Saved routine ${routine.id} was not stored.`);
      }
      return toSavedRoutine(stored);
    },

    async remove(id) {
      await db.delete(savedRoutines).where(eq(savedRoutines.id, id));
    },
  };
}
