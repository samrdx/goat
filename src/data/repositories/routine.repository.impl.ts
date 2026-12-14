import { desc, eq } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { savedRoutines, weeklyPlan } from '@/data/schema';
import {
  decodeRoutineTargets,
  decodeTimedBlocks,
  isValidRoutineTarget,
  isValidTimedBlock,
  type RoutineEquipment,
  type RoutineGoal,
  type RoutineLevel,
  type SavedRoutine,
} from '@/domain/routine';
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
  const targets = decodeRoutineTargets(row.targets) ?? [];
  const timedBlocks = decodeTimedBlocks(row.timedBlocks) ?? [];
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle,
    exerciseNames: decodeExerciseNames(row.exerciseNames),
    level: row.level as RoutineLevel,
    goal: row.goal as RoutineGoal,
    equipment: row.equipment as RoutineEquipment,
    createdAt: row.createdAt,
    // Old rows hold null; a corrupt cell degrades to empty like `exerciseNames`.
    // Empty means absent, so a routine with no program has the shape it always had.
    ...(targets.length > 0 ? { targets } : {}),
    ...(timedBlocks.length > 0 ? { timedBlocks } : {}),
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
      const targets = routine.targets ?? [];
      const timedBlocks = routine.timedBlocks ?? [];
      if (!targets.every(isValidRoutineTarget)) {
        throw new Error('La rutina tiene un objetivo de ejercicio inválido.');
      }
      if (!timedBlocks.every(isValidTimedBlock)) {
        throw new Error('La rutina tiene un bloque cronometrado inválido.');
      }
      const row = {
        id: routine.id,
        name: routine.name,
        subtitle: routine.subtitle,
        level: routine.level,
        goal: routine.goal,
        equipment: routine.equipment,
        exerciseNames: JSON.stringify(routine.exerciseNames),
        createdAt: routine.createdAt,
        // An empty program is stored as null, the same as a row that never had one.
        targets: targets.length > 0 ? JSON.stringify(targets) : null,
        timedBlocks: timedBlocks.length > 0 ? JSON.stringify(timedBlocks) : null,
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
      // A weekday must not keep proposing a routine that no longer exists.
      await db.delete(weeklyPlan).where(eq(weeklyPlan.routineId, id));
    },
  };
}
