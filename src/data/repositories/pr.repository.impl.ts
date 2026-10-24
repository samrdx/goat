import { and, desc, eq, gt, inArray } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { personalRecords, sessionExercises, sets } from '@/data/schema';
import { computePrCandidates } from '@/domain/pr';
import type { PersonalRecord, PersonalRecordKind } from '@/domain/types';
import type { PrRepository } from './pr.repository';

function newId(): string {
  return `pr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

type PrRow = typeof personalRecords.$inferSelect;

function toRecord(row: PrRow): PersonalRecord {
  return {
    id: row.id,
    exerciseId: row.exerciseId,
    kind: row.kind as PersonalRecordKind,
    value: row.value,
    setId: row.setId,
    achievedAt: row.achievedAt,
  };
}

export function createPrRepository(db: Database): PrRepository {
  return {
    async listByExercise(exerciseId) {
      const rows = await db
        .select()
        .from(personalRecords)
        .where(eq(personalRecords.exerciseId, exerciseId));
      return rows.map(toRecord);
    },

    async listRecent(limit) {
      const rows = await db
        .select()
        .from(personalRecords)
        .orderBy(desc(personalRecords.achievedAt))
        .limit(limit);
      return rows.map(toRecord);
    },

    /**
     * Recomputes all-time PRs for every exercise touched by a session.
     *
     * A PR is all-time, not session-scoped, so the candidates are derived from
     * every working set of that exercise. Records are materialized here instead
     * of being recomputed on each render: the history screen reads one row per
     * kind, and a workout log can grow forever.
     */
    async recomputeForSession(sessionId) {
      const touched = await db
        .select({ exerciseId: sessionExercises.exerciseId })
        .from(sessionExercises)
        .where(eq(sessionExercises.sessionId, sessionId));

      const exerciseIds = [...new Set(touched.map((row) => row.exerciseId))];
      if (exerciseIds.length === 0) {
        return [];
      }

      const allSets = await db
        .select({
          sessionExerciseId: sets.sessionExerciseId,
          id: sets.id,
          setNumber: sets.setNumber,
          weightKg: sets.weightKg,
          reps: sets.reps,
          rir: sets.rir,
          isWarmup: sets.isWarmup,
          completedAt: sets.completedAt,
          exerciseId: sessionExercises.exerciseId,
        })
        .from(sets)
        .innerJoin(sessionExercises, eq(sets.sessionExerciseId, sessionExercises.id))
        .where(inArray(sessionExercises.exerciseId, exerciseIds));

      const written: PersonalRecord[] = [];
      const achievedAt = new Date().toISOString();

      for (const exerciseId of exerciseIds) {
        const exerciseSets = allSets
          .filter((row) => row.exerciseId === exerciseId)
          .map((row) => ({
            id: row.id,
            sessionExerciseId: row.sessionExerciseId,
            setNumber: row.setNumber,
            weightKg: row.weightKg,
            reps: row.reps,
            rir: row.rir,
            isWarmup: row.isWarmup,
            completedAt: row.completedAt,
          }));

        for (const candidate of computePrCandidates(exerciseSets)) {
          const [existing] = await db
            .select()
            .from(personalRecords)
            .where(
              and(
                eq(personalRecords.exerciseId, exerciseId),
                eq(personalRecords.kind, candidate.kind),
              ),
            )
            .limit(1);

          if (!existing) {
            const row: PrRow = {
              id: newId(),
              exerciseId,
              kind: candidate.kind,
              value: candidate.value,
              setId: candidate.setId,
              achievedAt,
            };
            await db.insert(personalRecords).values(row);
            written.push(toRecord(row));
            continue;
          }

          if (candidate.value > existing.value) {
            await db
              .update(personalRecords)
              .set({ value: candidate.value, setId: candidate.setId, achievedAt })
              .where(and(eq(personalRecords.id, existing.id), gt(personalRecords.value, -1)));
            written.push({
              ...toRecord(existing),
              value: candidate.value,
              setId: candidate.setId,
              achievedAt,
            });
          }
        }
      }

      return written;
    },
  };
}
