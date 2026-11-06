import { and, desc, eq, gt, inArray, isNotNull } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { personalRecords, sessionExercises, sessions, sets } from '@/data/schema';
import { computePrCandidates } from '@/domain/pr';
import type { PersonalRecord, PersonalRecordKind, WorkoutSet } from '@/domain/types';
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

/**
 * Every set of finished sessions for the given exercises, grouped by exercise id.
 *
 * Sets of an open session never hold a record: they can still be corrected or
 * deleted, and neither path rebuilds records, so a record pointing at one could
 * outlive the lift it claims. Several sessions may be open at once, so this
 * filter is what keeps that true.
 */
async function loadSetsByExercise(
  db: Database,
  exerciseIds: readonly string[],
): Promise<Map<string, WorkoutSet[]>> {
  const rows = await db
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
    .innerJoin(sessions, eq(sessionExercises.sessionId, sessions.id))
    .where(
      and(inArray(sessionExercises.exerciseId, [...exerciseIds]), isNotNull(sessions.finishedAt)),
    );

  const byExercise = new Map<string, WorkoutSet[]>(exerciseIds.map((id) => [id, []]));
  for (const { exerciseId, ...set } of rows) {
    byExercise.get(exerciseId)?.push(set);
  }
  return byExercise;
}

/**
 * Rebuilds the personal records of the given exercises from the sets that are
 * left, after sets were removed.
 *
 * Removing sets can only lower a record, which `recomputeForSession` never
 * does. Each kind is set to the best surviving candidate; when no working set
 * is left, the exercise has no record. A rebuilt record is dated when its set
 * was lifted, and a record whose set still holds the same value is untouched.
 *
 * Runs inside the caller's transaction; it opens none of its own.
 */
export async function rebuildPersonalRecords(
  db: Database,
  exerciseIds: readonly string[],
): Promise<void> {
  if (exerciseIds.length === 0) {
    return;
  }

  const setsByExercise = await loadSetsByExercise(db, exerciseIds);

  for (const exerciseId of exerciseIds) {
    const exerciseSets = setsByExercise.get(exerciseId) ?? [];
    const candidates = computePrCandidates(exerciseSets);
    if (candidates.length === 0) {
      await db.delete(personalRecords).where(eq(personalRecords.exerciseId, exerciseId));
      continue;
    }

    const existing = await db
      .select()
      .from(personalRecords)
      .where(eq(personalRecords.exerciseId, exerciseId));
    const completedAtBySet = new Map(exerciseSets.map((set) => [set.id, set.completedAt]));

    for (const candidate of candidates) {
      const record = existing.find((row) => row.kind === candidate.kind);
      if (record && record.value === candidate.value) {
        continue;
      }
      const achievedAt = completedAtBySet.get(candidate.setId) ?? new Date().toISOString();
      if (record) {
        await db
          .update(personalRecords)
          .set({ value: candidate.value, setId: candidate.setId, achievedAt })
          .where(eq(personalRecords.id, record.id));
        continue;
      }
      await db.insert(personalRecords).values({
        id: newId(),
        exerciseId,
        kind: candidate.kind,
        value: candidate.value,
        setId: candidate.setId,
        achievedAt,
      });
    }
  }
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

      const setsByExercise = await loadSetsByExercise(db, exerciseIds);

      const written: PersonalRecord[] = [];
      const achievedAt = new Date().toISOString();

      for (const exerciseId of exerciseIds) {
        const exerciseSets = setsByExercise.get(exerciseId) ?? [];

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
