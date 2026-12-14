import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, sql } from 'drizzle-orm';

import { type Database, runExclusive } from '@/data/db';
import { exercises, sessionExercises, sessions, sets, timedSets } from '@/data/schema';
import { normalizeExerciseKey } from '@/domain/exercise-name';
import {
  decodeTargetOverrides,
  isValidRoutineTarget,
  type TargetOverrides,
} from '@/domain/routine';
import { isIdleBeyond } from '@/domain/session';
import { isValidTimedDuration, isValidTimedRounds } from '@/domain/timed-set';
import type { SessionExercise, TimedSet, WorkoutSession, WorkoutSet } from '@/domain/types';
import { rebuildPersonalRecords } from './pr.repository.impl';
import type {
  AbandonedSessionsReport,
  LogSetInput,
  LogTimedSetInput,
  SessionRepository,
} from './session.repository';

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Runs `work` inside one transaction, as a unit, on the shared connection.
 *
 * Drizzle's better-sqlite3 transaction is synchronous and expo-sqlite's is not,
 * so the boundary is driven with plain statements both drivers share. A
 * ROLLBACK that fails because SQLite already ended the transaction (a constraint
 * with RAISE(ROLLBACK), a full disk) must not hide the error that caused it, so
 * that one case is ignored and the original error is rethrown. Any other
 * ROLLBACK failure leaves the connection in an unknown state, so it is reported
 * together with the original error instead of being swallowed.
 */
async function inTransaction(db: Database, work: (tx: Database) => Promise<void>): Promise<void> {
  // `tx` is the only handle the body may use: on web it owns the connection
  // until COMMIT or ROLLBACK, and queries on `db` wait for it (see `runExclusive`).
  await runExclusive(db, async (tx) => {
    await tx.run(sql.raw('BEGIN'));
    try {
      await work(tx);
      await tx.run(sql.raw('COMMIT'));
    } catch (error) {
      try {
        await tx.run(sql.raw('ROLLBACK'));
      } catch (rollbackError) {
        if (!isNoActiveTransaction(rollbackError)) {
          throw new TransactionRollbackError(error, rollbackError);
        }
      }
      throw error;
    }
  });
}

/** Every message along an error's `cause` chain; Drizzle wraps the driver's error. */
function messageChain(error: unknown): string[] {
  const messages: string[] = [];
  let current: unknown = error;
  while (current !== undefined && current !== null && messages.length < 8) {
    messages.push(current instanceof Error ? current.message : String(current));
    current = current instanceof Error ? current.cause : undefined;
  }
  return messages;
}

function isNoActiveTransaction(error: unknown): boolean {
  return messageChain(error).some((message) => /no transaction is active/i.test(message));
}

/** A ROLLBACK that failed after `original` had already failed the transaction. */
class TransactionRollbackError extends Error {
  constructor(
    readonly original: unknown,
    readonly rollbackError: unknown,
  ) {
    super(
      `ROLLBACK failed (${messageChain(rollbackError).join(': ')}) after: ${messageChain(original).join(': ')}`,
    );
    this.name = 'TransactionRollbackError';
  }
}

type SessionRow = typeof sessions.$inferSelect;
type SetRow = typeof sets.$inferSelect;

function toSet(row: SetRow): WorkoutSet {
  return {
    id: row.id,
    sessionExerciseId: row.sessionExerciseId,
    setNumber: row.setNumber,
    weightKg: row.weightKg,
    reps: row.reps,
    rir: row.rir,
    isWarmup: row.isWarmup,
    completedAt: row.completedAt,
  };
}

function toTimedSet(row: typeof timedSets.$inferSelect): TimedSet {
  return {
    id: row.id,
    sessionExerciseId: row.sessionExerciseId,
    setNumber: row.setNumber,
    durationSeconds: row.durationSeconds,
    rounds: row.rounds,
    blockName: row.blockName,
    completedAt: row.completedAt,
  };
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const list = groups.get(key(item));
    if (list) {
      list.push(item);
    } else {
      groups.set(key(item), [item]);
    }
  }
  return groups;
}

/**
 * Hydrates any number of sessions in at most three queries: one for their
 * exercises, one for those exercises' sets and one for their timed sets.
 *
 * Both reads filter by the ids already in hand, so the sets read goes through
 * `sets_session_exercise_idx` instead of scanning the table. The returned list
 * keeps the order of `rows`.
 */
async function hydrateSessions(
  db: Database,
  rows: readonly SessionRow[],
): Promise<WorkoutSession[]> {
  if (rows.length === 0) {
    return [];
  }

  const exerciseRows = await db
    .select()
    .from(sessionExercises)
    .where(
      inArray(
        sessionExercises.sessionId,
        rows.map((row) => row.id),
      ),
    )
    .orderBy(asc(sessionExercises.position));

  const exerciseIds = exerciseRows.map((exercise) => exercise.id);
  const setRows =
    exerciseIds.length === 0
      ? []
      : await db.select().from(sets).where(inArray(sets.sessionExerciseId, exerciseIds));
  const timedSetRows =
    exerciseIds.length === 0
      ? []
      : await db.select().from(timedSets).where(inArray(timedSets.sessionExerciseId, exerciseIds));

  const exercisesBySession = groupBy(exerciseRows, (exercise) => exercise.sessionId);
  const setsByExercise = groupBy(setRows.map(toSet), (set) => set.sessionExerciseId);
  const timedByExercise = groupBy(timedSetRows.map(toTimedSet), (set) => set.sessionExerciseId);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    notes: row.notes,
    routineId: row.routineId,
    // A cell that cannot be read is dropped rather than failing the whole session.
    targetOverrides: decodeTargetOverrides(row.targetOverrides) ?? {},
    exercises: (exercisesBySession.get(row.id) ?? []).map<SessionExercise>((exercise) => ({
      id: exercise.id,
      sessionId: exercise.sessionId,
      exerciseId: exercise.exerciseId,
      position: exercise.position,
      notes: exercise.notes,
      sets: (setsByExercise.get(exercise.id) ?? []).sort((a, b) => a.setNumber - b.setNumber),
      timedSets: (timedByExercise.get(exercise.id) ?? []).sort((a, b) => a.setNumber - b.setNumber),
    })),
  }));
}

async function hydrateSession(db: Database, row: SessionRow): Promise<WorkoutSession> {
  const [session] = await hydrateSessions(db, [row]);
  if (!session) {
    throw new Error(`Session could not be hydrated: ${row.id}`);
  }
  return session;
}

/**
 * True for a session with at least one logged set, timed or not. Applied in SQL
 * so `LIMIT` counts only sessions the lifter actually trained in. A timed set
 * counts as work: a treadmill-only day must not vanish from the history.
 */
const hasLoggedSet = sql`(EXISTS (
  SELECT 1 FROM ${sets}
  INNER JOIN ${sessionExercises} ON ${sets.sessionExerciseId} = ${sessionExercises.id}
  WHERE ${sessionExercises.sessionId} = ${sessions.id}
) OR EXISTS (
  SELECT 1 FROM ${timedSets}
  INNER JOIN ${sessionExercises} ON ${timedSets.sessionExerciseId} = ${sessionExercises.id}
  WHERE ${sessionExercises.sessionId} = ${sessions.id}
))`;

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

    async getById(sessionId) {
      const [row] = await db.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1);
      return row ? hydrateSession(db, row) : null;
    },

    async listOpenSessions(limit) {
      const rows = await db
        .select()
        .from(sessions)
        .where(isNull(sessions.finishedAt))
        .orderBy(desc(sessions.startedAt))
        .limit(limit);
      return hydrateSessions(db, rows);
    },

    async listFinishedSessions(limit) {
      const rows = await db
        .select()
        .from(sessions)
        .where(and(isNotNull(sessions.finishedAt), hasLoggedSet))
        .orderBy(desc(sessions.startedAt))
        .limit(limit);
      return hydrateSessions(db, rows);
    },

    async countOpenSessions() {
      const [row] = await db
        .select({ total: sql<number>`count(*)` })
        .from(sessions)
        .where(isNull(sessions.finishedAt));
      return Number(row?.total ?? 0);
    },

    /**
     * Deletes a whole session without leaving records behind it.
     *
     * `personal_records.set_id` cascades, so removing the sets also removes any
     * record they held, even when another session still has a set good enough
     * to hold it. The records of every exercise the session touched are rebuilt
     * from what is left, in the same transaction, so a failure keeps both the
     * session and its records.
     */
    async deleteSession(sessionId) {
      const [row] = await db
        .select({ id: sessions.id })
        .from(sessions)
        .where(eq(sessions.id, sessionId))
        .limit(1);
      if (!row) {
        return { deleted: false };
      }

      const touched = await db
        .select({ exerciseId: sessionExercises.exerciseId })
        .from(sessionExercises)
        .where(eq(sessionExercises.sessionId, sessionId));
      const exerciseIds = [...new Set(touched.map((exercise) => exercise.exerciseId))];

      await inTransaction(db, async (tx) => {
        await tx.delete(sessions).where(eq(sessions.id, sessionId));
        await rebuildPersonalRecords(tx, exerciseIds);
      });

      return { deleted: true };
    },

    /**
     * Closes ghost sessions instead of trusting the lifter to tap "Terminar".
     *
     * A session abandoned four days ago is not in progress: it blocks the resume
     * banner and, if it is ever closed, reports a four-day duration. The end of a
     * session is the last set logged, so that is what `finished_at` becomes.
     * Sessions with nothing logged are removed rather than kept as empty history.
     *
     * Closing a session is what makes its sets eligible for records, so the
     * records of the exercises of every closed session are rebuilt here. Closing
     * and rebuilding share one transaction: a closed session is no longer open,
     * so a later pass would never revisit it, and a crash between the two steps
     * would leave its best sets without a record for good. Discarded sessions
     * have no sets and need no rebuild.
     */
    async closeAbandonedSessions(idleHours) {
      const report: AbandonedSessionsReport = { closed: [], discarded: [] };
      const openRows = await db.select().from(sessions).where(isNull(sessions.finishedAt));
      if (openRows.length === 0) {
        return report;
      }

      const activity = await db
        .select({
          sessionId: sessionExercises.sessionId,
          lastSetAt: sql<string | null>`max(${sets.completedAt})`,
          setCount: sql<number>`count(${sets.id})`,
        })
        .from(sessionExercises)
        .leftJoin(sets, eq(sets.sessionExerciseId, sessionExercises.id))
        .where(
          inArray(
            sessionExercises.sessionId,
            openRows.map((row) => row.id),
          ),
        )
        .groupBy(sessionExercises.sessionId);

      // Timed sets are activity too: a session with only a treadmill block is not a ghost.
      const timedActivity = await db
        .select({
          sessionId: sessionExercises.sessionId,
          lastSetAt: sql<string | null>`max(${timedSets.completedAt})`,
          setCount: sql<number>`count(${timedSets.id})`,
        })
        .from(sessionExercises)
        .innerJoin(timedSets, eq(timedSets.sessionExerciseId, sessionExercises.id))
        .where(
          inArray(
            sessionExercises.sessionId,
            openRows.map((row) => row.id),
          ),
        )
        .groupBy(sessionExercises.sessionId);

      const bySession = new Map(
        activity.map((row) => [
          row.sessionId,
          { lastSetAt: row.lastSetAt, setCount: Number(row.setCount) },
        ]),
      );
      for (const timed of timedActivity) {
        const current = bySession.get(timed.sessionId);
        bySession.set(timed.sessionId, {
          lastSetAt:
            current?.lastSetAt && timed.lastSetAt && current.lastSetAt > timed.lastSetAt
              ? current.lastSetAt
              : (timed.lastSetAt ?? current?.lastSetAt ?? null),
          setCount: (current?.setCount ?? 0) + Number(timed.setCount),
        });
      }
      const now = Date.now();

      // Decide before writing: a launch with sessions open but none idle must not
      // open a transaction, because a nested BEGIN would fail on the shared
      // connection and leaving one open would block the next write.
      const toDiscard: string[] = [];
      const toClose: { id: string; lastActivity: string }[] = [];
      for (const row of openRows) {
        const stats = bySession.get(row.id);
        const lastActivity = stats?.lastSetAt ?? row.startedAt;
        if (!isIdleBeyond(lastActivity, now, idleHours)) {
          continue;
        }
        if (Number(stats?.setCount ?? 0) === 0) {
          toDiscard.push(row.id);
          continue;
        }
        toClose.push({ id: row.id, lastActivity });
      }

      if (toDiscard.length === 0 && toClose.length === 0) {
        return report;
      }

      await inTransaction(db, async (tx) => {
        for (const id of toDiscard) {
          await tx.delete(sessions).where(eq(sessions.id, id));
          report.discarded.push(id);
        }
        for (const session of toClose) {
          await tx
            .update(sessions)
            .set({ finishedAt: session.lastActivity })
            .where(eq(sessions.id, session.id));
          report.closed.push(session.id);
        }
        if (toClose.length > 0) {
          const touched = await tx
            .select({ exerciseId: sessionExercises.exerciseId })
            .from(sessionExercises)
            .where(
              inArray(
                sessionExercises.sessionId,
                toClose.map((session) => session.id),
              ),
            );
          await rebuildPersonalRecords(tx, [...new Set(touched.map((row) => row.exerciseId))]);
        }
      });

      return report;
    },

    /**
     * Opens a new session, even while others are open.
     *
     * Open sessions are listed and resumed by id, so a new one no longer
     * strands the sets of another.
     */
    async startSession() {
      const row: SessionRow = {
        id: newId('se'),
        name: null,
        startedAt: new Date().toISOString(),
        finishedAt: null,
        notes: null,
        routineId: null,
        targetOverrides: null,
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
      return { ...row, sets: [], timedSets: [] };
    },

    async removeExerciseFromSession(sessionExerciseId) {
      await db.delete(sessionExercises).where(eq(sessionExercises.id, sessionExerciseId));
    },

    async logSet(input: LogSetInput) {
      // After the highest number, not the count: unchecking a non-last set must
      // not let the next one reuse a number still held by another set.
      const [highest] = await db
        .select({ value: sql<number | null>`max(${sets.setNumber})` })
        .from(sets)
        .where(eq(sets.sessionExerciseId, input.sessionExerciseId));
      const row = {
        id: newId('st'),
        sessionExerciseId: input.sessionExerciseId,
        setNumber: Number(highest?.value ?? 0) + 1,
        weightKg: input.weightKg,
        reps: input.reps,
        rir: input.rir ?? null,
        isWarmup: input.isWarmup ?? false,
        completedAt: new Date().toISOString(),
      };
      await db.insert(sets).values(row);
      return row;
    },

    /**
     * Removes a set, and with it any personal record it held.
     *
     * `personal_records.set_id` cascades, so deleting the set of a finished
     * session would drop a record without falling back to the next best set.
     * The exercise's records are rebuilt in the same transaction. A set of an
     * open session never holds a record (see `loadSetsByExercise`), so there
     * is nothing to rebuild and the records are left as they are.
     */
    async deleteSet(setId) {
      const [row] = await db
        .select({
          exerciseId: sessionExercises.exerciseId,
          finishedAt: sessions.finishedAt,
        })
        .from(sets)
        .innerJoin(sessionExercises, eq(sets.sessionExerciseId, sessionExercises.id))
        .innerJoin(sessions, eq(sessionExercises.sessionId, sessions.id))
        .where(eq(sets.id, setId))
        .limit(1);
      if (!row || row.finishedAt === null) {
        await db.delete(sets).where(eq(sets.id, setId));
        return;
      }
      await inTransaction(db, async (tx) => {
        await tx.delete(sets).where(eq(sets.id, setId));
        await rebuildPersonalRecords(tx, [row.exerciseId]);
      });
    },

    async logTimedSet(input: LogTimedSetInput) {
      if (!isValidTimedDuration(input.durationSeconds)) {
        throw new Error('La duración debe ser un entero de segundos mayor a 0.');
      }
      const rounds = input.rounds ?? null;
      if (rounds !== null && !isValidTimedRounds(rounds)) {
        throw new Error('Las rondas deben ser un entero mayor a 0.');
      }
      const [owner] = await db
        .select({ id: sessionExercises.id })
        .from(sessionExercises)
        .where(eq(sessionExercises.id, input.sessionExerciseId))
        .limit(1);
      if (!owner) {
        throw new Error(`Unknown session exercise: ${input.sessionExerciseId}`);
      }

      // Highest number + 1, not a count: after removing a non-last set a count
      // would repeat a number that is still in use.
      const [highest] = await db
        .select({ value: sql<number | null>`max(${timedSets.setNumber})` })
        .from(timedSets)
        .where(eq(timedSets.sessionExerciseId, input.sessionExerciseId));
      const row = {
        id: newId('ts'),
        sessionExerciseId: input.sessionExerciseId,
        setNumber: Number(highest?.value ?? 0) + 1,
        durationSeconds: input.durationSeconds,
        rounds,
        blockName: input.blockName ?? null,
        completedAt: new Date().toISOString(),
      };
      await db.insert(timedSets).values(row);
      return row;
    },

    async removeTimedSet(timedSetId) {
      await db.delete(timedSets).where(eq(timedSets.id, timedSetId));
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
      const rows = await db
        .select()
        .from(sessions)
        .where(hasLoggedSet)
        .orderBy(desc(sessions.startedAt))
        .limit(limit);
      return hydrateSessions(db, rows);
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

    /**
     * Opens a new session cloned from a finished one, beside any open ones.
     *
     * Only the exercise list is cloned. Completed sets belong to the workout the
     * lifter already did; the screen prefills the next draft from
     * `getLastSetsForExercise`, so copying them here would fake work never done.
     */
    async repeatSession(sourceSessionId) {
      const [source] = await db
        .select()
        .from(sessions)
        .where(eq(sessions.id, sourceSessionId))
        .limit(1);
      if (!source) {
        throw new Error(`Unknown session: ${sourceSessionId}`);
      }
      if (source.finishedAt === null) {
        throw new Error(`Session is still open: ${sourceSessionId}`);
      }

      const sourceExercises = await db
        .select()
        .from(sessionExercises)
        .where(eq(sessionExercises.sessionId, sourceSessionId))
        .orderBy(asc(sessionExercises.position));

      const row: SessionRow = {
        id: newId('se'),
        name: null,
        startedAt: new Date().toISOString(),
        finishedAt: null,
        notes: null,
        // Keep the routine so the week streak can mark the repeat completed.
        routineId: source.routineId,
        // Overrides were for the source session only.
        targetOverrides: null,
      };

      await inTransaction(db, async (tx) => {
        await tx.insert(sessions).values(row);
        if (sourceExercises.length > 0) {
          await tx.insert(sessionExercises).values(
            sourceExercises.map((exercise) => ({
              id: newId('sx'),
              sessionId: row.id,
              exerciseId: exercise.exerciseId,
              position: exercise.position,
              notes: exercise.notes,
            })),
          );
        }
      });

      return hydrateSession(db, row);
    },

    async setSessionExerciseNote(sessionExerciseId, note) {
      const [row] = await db
        .select()
        .from(sessionExercises)
        .where(eq(sessionExercises.id, sessionExerciseId))
        .limit(1);
      if (!row) {
        throw new Error(`Unknown session exercise: ${sessionExerciseId}`);
      }
      const trimmed = note.trim();
      await db
        .update(sessionExercises)
        .set({ notes: trimmed.length > 0 ? trimmed : null })
        .where(eq(sessionExercises.id, sessionExerciseId));
    },

    async setRoutine(sessionId, routineId) {
      const [row] = await db
        .select({ id: sessions.id })
        .from(sessions)
        .where(eq(sessions.id, sessionId))
        .limit(1);
      if (!row) {
        throw new Error(`Unknown session: ${sessionId}`);
      }
      await db.update(sessions).set({ routineId }).where(eq(sessions.id, sessionId));
    },

    async setTargetOverride(sessionId, exerciseName, target) {
      const key = normalizeExerciseKey(exerciseName);
      if (
        target !== null &&
        (key.length === 0 ||
          !isValidRoutineTarget(target) ||
          normalizeExerciseKey(target.exerciseName) !== key)
      ) {
        throw new Error('El objetivo de la sesión no es válido.');
      }

      // Read, change and write in one transaction so two edits cannot overwrite each other.
      await inTransaction(db, async (tx) => {
        const [row] = await tx
          .select({ targetOverrides: sessions.targetOverrides })
          .from(sessions)
          .where(eq(sessions.id, sessionId))
          .limit(1);
        if (!row) {
          throw new Error(`Unknown session: ${sessionId}`);
        }
        const kept: TargetOverrides = {};
        for (const [name, entry] of Object.entries(
          decodeTargetOverrides(row.targetOverrides) ?? {},
        )) {
          if (normalizeExerciseKey(name) !== key) {
            kept[name] = entry;
          }
        }
        const next = target === null ? kept : { ...kept, [target.exerciseName]: target };
        await tx
          .update(sessions)
          .set({ targetOverrides: Object.keys(next).length > 0 ? JSON.stringify(next) : null })
          .where(eq(sessions.id, sessionId));
      });
    },

    async listSessionsStartedBetween(fromIso, toIso) {
      const rows = await db
        .select()
        .from(sessions)
        .where(and(gte(sessions.startedAt, fromIso), lt(sessions.startedAt, toIso)))
        .orderBy(asc(sessions.startedAt));
      return hydrateSessions(db, rows);
    },

    async renameSession(sessionId, name) {
      const [row] = await db.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1);
      if (!row) {
        throw new Error(`Unknown session: ${sessionId}`);
      }
      const trimmed = name.trim();
      await db
        .update(sessions)
        .set({ name: trimmed.length > 0 ? trimmed : null })
        .where(eq(sessions.id, sessionId));
    },

    /**
     * Corrects a set of an open session.
     *
     * Only the patched fields change: the set number is the order the lifter
     * logged and `completedAt` is when it happened, so neither is editable.
     * Personal records are recomputed on `completeSession`, never here.
     */
    async updateSet(setId, patch) {
      const [row] = await db
        .select({
          id: sets.id,
          sessionExerciseId: sets.sessionExerciseId,
          sessionFinishedAt: sessions.finishedAt,
          setNumber: sets.setNumber,
          weightKg: sets.weightKg,
          reps: sets.reps,
          rir: sets.rir,
          isWarmup: sets.isWarmup,
          completedAt: sets.completedAt,
        })
        .from(sets)
        .innerJoin(sessionExercises, eq(sets.sessionExerciseId, sessionExercises.id))
        .innerJoin(sessions, eq(sessionExercises.sessionId, sessions.id))
        .where(eq(sets.id, setId))
        .limit(1);

      if (!row) {
        throw new Error(`Unknown set: ${setId}`);
      }

      if (row.sessionFinishedAt !== null) {
        throw new Error(`Set does not belong to an open session: ${setId}`);
      }

      const changes: Partial<Pick<SetRow, 'weightKg' | 'reps' | 'isWarmup'>> = {};
      if (patch.weightKg !== undefined) {
        changes.weightKg = patch.weightKg;
      }
      if (patch.reps !== undefined) {
        changes.reps = patch.reps;
      }
      if (patch.isWarmup !== undefined) {
        changes.isWarmup = patch.isWarmup;
      }

      if (Object.keys(changes).length === 0) {
        return toSet(row);
      }

      await db.update(sets).set(changes).where(eq(sets.id, setId));
      const [updated] = await db.select().from(sets).where(eq(sets.id, setId)).limit(1);
      if (!updated) {
        throw new Error(`Unknown set: ${setId}`);
      }
      return toSet(updated);
    },
  };
}
