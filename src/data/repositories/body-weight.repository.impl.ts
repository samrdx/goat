import { and, asc, desc, eq, gte, lte } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { bodyWeights } from '@/data/schema';
import { type BodyWeight, isValidBodyWeightKg, isValidDay } from '@/domain/body-weight';
import type { BodyWeightRepository } from './body-weight.repository';

function newId(): string {
  return `bw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function toBodyWeight(row: typeof bodyWeights.$inferSelect): BodyWeight {
  return { id: row.id, day: row.day, weightKg: row.weightKg, recordedAt: row.recordedAt };
}

export function createBodyWeightRepository(db: Database): BodyWeightRepository {
  return {
    async record(day, weightKg) {
      if (!isValidDay(day)) {
        throw new Error('El día debe tener el formato AAAA-MM-DD.');
      }
      if (!isValidBodyWeightKg(weightKg)) {
        throw new Error('El peso debe estar entre 20 y 400 kg.');
      }

      const recordedAt = new Date().toISOString();
      await db
        .insert(bodyWeights)
        .values({ id: newId(), day, weightKg, recordedAt })
        .onConflictDoUpdate({ target: bodyWeights.day, set: { weightKg, recordedAt } });

      const rows = await db.select().from(bodyWeights).where(eq(bodyWeights.day, day)).limit(1);
      const stored = rows[0];
      if (!stored) throw new Error('No se pudo guardar el peso.');
      return toBodyWeight(stored);
    },

    async listBetween(fromDay, toDay) {
      const rows = await db
        .select()
        .from(bodyWeights)
        .where(and(gte(bodyWeights.day, fromDay), lte(bodyWeights.day, toDay)))
        .orderBy(asc(bodyWeights.day));
      return rows.map(toBodyWeight);
    },

    async latest() {
      const rows = await db.select().from(bodyWeights).orderBy(desc(bodyWeights.day)).limit(1);
      return rows[0] ? toBodyWeight(rows[0]) : null;
    },

    async remove(day) {
      await db.delete(bodyWeights).where(eq(bodyWeights.day, day));
    },
  };
}
