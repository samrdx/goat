import type { Database } from '@/data/db';
import { migrate } from '@/data/db';
import {
  bodyWeights,
  exercises,
  personalRecords,
  savedRoutines,
  sessionExercises,
  sessions,
  sets,
  settings,
  timedSets,
  weeklyPlan,
} from '@/data/schema';
import { isValidBodyWeightKg, isValidDay } from '@/domain/body-weight';
import { decodeRoutineTargets, decodeTargetOverrides, decodeTimedBlocks } from '@/domain/routine';
import { isValidTimedDuration, isValidTimedRounds } from '@/domain/timed-set';
import { isWeekday } from '@/domain/weekly-plan';

/**
 * Whole-database backup.
 *
 * A no-cloud app has exactly one way to survive a lost phone, so the export is
 * a complete, versioned JSON of every table and the import is all-or-nothing
 * inside a transaction.
 */

/**
 * Version 2 adds `sessions.routineId`. A version 1 file has no such key and its
 * sessions import with a null routine. Version 3 adds `bodyWeights`; older
 * files have none and import with no weights. Version 4 adds `timedSets`,
 * `weeklyPlan` and the `targets` / `timedBlocks` columns of saved routines;
 * older files have none of them and import with no timed sets, no plan and
 * routines without a program. Version 5 adds `sessions.targetOverrides`; older
 * files have none and their sessions import with no overrides.
 */
export const BACKUP_VERSION = 5;

export interface BackupFile {
  app: 'goat';
  version: number;
  exportedAt: string;
  tables: {
    exercises: unknown[];
    sessions: unknown[];
    sessionExercises: unknown[];
    sets: unknown[];
    personalRecords: unknown[];
    settings: unknown[];
    /** Absent in files exported before saved routines were persisted. */
    savedRoutines?: unknown[];
    /** Absent in files exported before body weight existed (versions 1 and 2). */
    bodyWeights?: unknown[];
    /** Absent in files exported before timed sets existed (versions 1 to 3). */
    timedSets?: unknown[];
    /** Absent in files exported before the weekly plan existed (versions 1 to 3). */
    weeklyPlan?: unknown[];
  };
}

export async function buildBackup(db: Database): Promise<BackupFile> {
  const [
    exerciseRows,
    sessionRows,
    sessionExerciseRows,
    setRows,
    recordRows,
    settingRows,
    savedRoutineRows,
    bodyWeightRows,
    timedSetRows,
    weeklyPlanRows,
  ] = await Promise.all([
    db.select().from(exercises),
    db.select().from(sessions),
    db.select().from(sessionExercises),
    db.select().from(sets),
    db.select().from(personalRecords),
    db.select().from(settings),
    db.select().from(savedRoutines),
    db.select().from(bodyWeights),
    db.select().from(timedSets),
    db.select().from(weeklyPlan),
  ]);

  return {
    app: 'goat',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    tables: {
      exercises: exerciseRows,
      sessions: sessionRows,
      sessionExercises: sessionExerciseRows,
      sets: setRows,
      personalRecords: recordRows,
      settings: settingRows,
      savedRoutines: savedRoutineRows,
      bodyWeights: bodyWeightRows,
      timedSets: timedSetRows,
      weeklyPlan: weeklyPlanRows,
    },
  };
}

export function parseBackup(raw: string): BackupFile {
  const parsed = JSON.parse(raw) as BackupFile;
  if (parsed.app !== 'goat') {
    throw new Error('El archivo no es un respaldo de Goat.');
  }
  if (parsed.version > BACKUP_VERSION) {
    throw new Error('El respaldo es de una versión más nueva de la app.');
  }
  if (!parsed.tables || typeof parsed.tables !== 'object') {
    throw new Error('Al respaldo le faltan las tablas.');
  }
  return parsed;
}

function assertValidBodyWeights(rows: readonly unknown[]): void {
  const days = new Set<string>();
  for (const row of rows) {
    const candidate = row as { day?: unknown; weightKg?: unknown };
    const day = candidate.day;
    const weightKg = candidate.weightKg;
    if (
      typeof day !== 'string' ||
      !isValidDay(day) ||
      typeof weightKg !== 'number' ||
      !isValidBodyWeightKg(weightKg) ||
      days.has(day)
    ) {
      throw new Error('El respaldo tiene un peso corporal inválido.');
    }
    days.add(day);
  }
}

function assertValidExercises(rows: readonly unknown[]): void {
  for (const row of rows) {
    const { kind } = row as { kind?: unknown };
    if (kind !== undefined && kind !== 'strength' && kind !== 'timed') {
      throw new Error('El respaldo tiene un ejercicio inválido.');
    }
  }
}

function assertValidSavedRoutinePrograms(rows: readonly unknown[]): void {
  for (const row of rows) {
    const { targets, timedBlocks } = row as { targets?: unknown; timedBlocks?: unknown };
    const isCell = (cell: unknown) =>
      cell === undefined || cell === null || typeof cell === 'string';
    if (
      !isCell(targets) ||
      !isCell(timedBlocks) ||
      decodeRoutineTargets((targets as string | null | undefined) ?? null) === null ||
      decodeTimedBlocks((timedBlocks as string | null | undefined) ?? null) === null
    ) {
      throw new Error('El respaldo tiene una rutina con un programa inválido.');
    }
  }
}

function assertValidSessions(rows: readonly unknown[]): void {
  for (const row of rows) {
    const { targetOverrides } = row as { targetOverrides?: unknown };
    if (
      targetOverrides !== undefined &&
      targetOverrides !== null &&
      (typeof targetOverrides !== 'string' || decodeTargetOverrides(targetOverrides) === null)
    ) {
      throw new Error('El respaldo tiene objetivos de sesión inválidos.');
    }
  }
}

function assertValidTimedSets(
  rows: readonly unknown[],
  sessionExerciseRows: readonly unknown[],
): void {
  const owners = new Set(sessionExerciseRows.map((row) => (row as { id?: unknown }).id));
  const ids = new Set<unknown>();
  for (const row of rows) {
    const candidate = row as {
      id?: unknown;
      sessionExerciseId?: unknown;
      setNumber?: unknown;
      durationSeconds?: unknown;
      rounds?: unknown;
      blockName?: unknown;
      completedAt?: unknown;
    };
    if (
      typeof candidate.id !== 'string' ||
      ids.has(candidate.id) ||
      !owners.has(candidate.sessionExerciseId) ||
      typeof candidate.setNumber !== 'number' ||
      !Number.isInteger(candidate.setNumber) ||
      !isValidTimedDuration(candidate.durationSeconds) ||
      (candidate.rounds !== null &&
        candidate.rounds !== undefined &&
        !isValidTimedRounds(candidate.rounds)) ||
      (candidate.blockName !== null &&
        candidate.blockName !== undefined &&
        typeof candidate.blockName !== 'string') ||
      typeof candidate.completedAt !== 'string'
    ) {
      throw new Error('El respaldo tiene una serie cronometrada inválida.');
    }
    ids.add(candidate.id);
  }
}

function assertValidWeeklyPlan(rows: readonly unknown[]): void {
  const weekdays = new Set<number>();
  for (const row of rows) {
    const { weekday, routineId } = row as { weekday?: unknown; routineId?: unknown };
    if (
      !isWeekday(weekday) ||
      typeof routineId !== 'string' ||
      routineId.trim().length === 0 ||
      weekdays.has(weekday)
    ) {
      throw new Error('El respaldo tiene un plan semanal inválido.');
    }
    weekdays.add(weekday);
  }
}

/**
 * Replaces the database contents with the backup.
 *
 * Destructive by design: a partial merge would leave two half-histories that
 * cannot be told apart. The caller must confirm before reaching here.
 */
export async function importBackup(db: Database, backup: BackupFile): Promise<void> {
  await migrate(db);

  const tables = backup.tables;
  // Additive since version 1: an older file simply has no saved routines.
  const savedRoutineRows = tables.savedRoutines ?? [];
  // Additive since version 3: an older file simply has no body weights.
  const bodyWeightRows = tables.bodyWeights ?? [];
  // Same rules as recording a weight by hand, checked before anything is
  // deleted so a bad file leaves the current data untouched.
  assertValidBodyWeights(bodyWeightRows);
  // Additive since version 4: an older file has no timed sets and no weekly plan.
  const timedSetRows = tables.timedSets ?? [];
  const weeklyPlanRows = tables.weeklyPlan ?? [];
  // Additive since version 4: an older exercise row has no kind and is strength.
  assertValidExercises(tables.exercises);
  // Additive since version 5: an older session row has no overrides.
  assertValidSessions(tables.sessions);
  assertValidSavedRoutinePrograms(savedRoutineRows);
  assertValidTimedSets(timedSetRows, tables.sessionExercises);
  assertValidWeeklyPlan(weeklyPlanRows);

  // Children first, then parents, to respect foreign keys.
  await db.delete(personalRecords);
  await db.delete(sets);
  await db.delete(timedSets);
  await db.delete(sessionExercises);
  await db.delete(sessions);
  await db.delete(exercises);
  await db.delete(settings);
  await db.delete(savedRoutines);
  await db.delete(bodyWeights);
  await db.delete(weeklyPlan);

  if (tables.exercises.length > 0) {
    await db.insert(exercises).values(
      (tables.exercises as (typeof exercises.$inferInsert)[]).map((row) => ({
        ...row,
        kind: row.kind ?? 'strength',
      })),
    );
  }
  if (tables.sessions.length > 0) {
    await db.insert(sessions).values(tables.sessions as (typeof sessions.$inferInsert)[]);
  }
  if (tables.sessionExercises.length > 0) {
    await db
      .insert(sessionExercises)
      .values(tables.sessionExercises as (typeof sessionExercises.$inferInsert)[]);
  }
  if (tables.sets.length > 0) {
    await db.insert(sets).values(tables.sets as (typeof sets.$inferInsert)[]);
  }
  if (timedSetRows.length > 0) {
    await db.insert(timedSets).values(timedSetRows as (typeof timedSets.$inferInsert)[]);
  }
  if (tables.personalRecords.length > 0) {
    await db
      .insert(personalRecords)
      .values(tables.personalRecords as (typeof personalRecords.$inferInsert)[]);
  }
  if (tables.settings.length > 0) {
    await db.insert(settings).values(tables.settings as (typeof settings.$inferInsert)[]);
  }
  if (savedRoutineRows.length > 0) {
    await db
      .insert(savedRoutines)
      .values(savedRoutineRows as (typeof savedRoutines.$inferInsert)[]);
  }
  if (bodyWeightRows.length > 0) {
    await db.insert(bodyWeights).values(bodyWeightRows as (typeof bodyWeights.$inferInsert)[]);
  }
  if (weeklyPlanRows.length > 0) {
    await db.insert(weeklyPlan).values(weeklyPlanRows as (typeof weeklyPlan.$inferInsert)[]);
  }
}
