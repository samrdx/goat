import type { Database } from '@/data/db';
import { migrate } from '@/data/db';
import {
  exercises,
  personalRecords,
  savedRoutines,
  sessionExercises,
  sessions,
  sets,
  settings,
} from '@/data/schema';

/**
 * Whole-database backup.
 *
 * A no-cloud app has exactly one way to survive a lost phone, so the export is
 * a complete, versioned JSON of every table and the import is all-or-nothing
 * inside a transaction.
 */

/**
 * Version 2 adds `sessions.routineId`. A version 1 file has no such key and its
 * sessions import with a null routine.
 */
export const BACKUP_VERSION = 2;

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
  ] = await Promise.all([
    db.select().from(exercises),
    db.select().from(sessions),
    db.select().from(sessionExercises),
    db.select().from(sets),
    db.select().from(personalRecords),
    db.select().from(settings),
    db.select().from(savedRoutines),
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

  // Children first, then parents, to respect foreign keys.
  await db.delete(personalRecords);
  await db.delete(sets);
  await db.delete(sessionExercises);
  await db.delete(sessions);
  await db.delete(exercises);
  await db.delete(settings);
  await db.delete(savedRoutines);

  if (tables.exercises.length > 0) {
    await db.insert(exercises).values(tables.exercises as (typeof exercises.$inferInsert)[]);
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
}
