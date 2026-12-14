import { eq } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { weeklyPlan } from '@/data/schema';
import { isWeekday, type WeeklyPlan } from '@/domain/weekly-plan';
import type { WeeklyPlanRepository } from './weekly-plan.repository';

const WEEKDAY_ERROR = 'El día de la semana debe ser un entero de 1 (lunes) a 7 (domingo).';

export function createWeeklyPlanRepository(db: Database): WeeklyPlanRepository {
  return {
    async get() {
      const rows = await db.select().from(weeklyPlan);
      const plan: WeeklyPlan = {};
      for (const row of rows) {
        if (isWeekday(row.weekday)) {
          plan[row.weekday] = row.routineId;
        }
      }
      return plan;
    },

    async set(weekday, routineId) {
      if (!isWeekday(weekday)) {
        throw new Error(WEEKDAY_ERROR);
      }
      if (routineId.trim().length === 0) {
        throw new Error('La rutina del plan no puede estar vacía.');
      }
      await db
        .insert(weeklyPlan)
        .values({ weekday, routineId })
        .onConflictDoUpdate({ target: weeklyPlan.weekday, set: { routineId } });
    },

    async clear(weekday) {
      if (!isWeekday(weekday)) {
        throw new Error(WEEKDAY_ERROR);
      }
      await db.delete(weeklyPlan).where(eq(weeklyPlan.weekday, weekday));
    },
  };
}
