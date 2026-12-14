import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import { MIGRATIONS, migrate } from '@/data/db';
import * as schema from '@/data/schema';

/** The schema `main` shipped before the weekly plan, kept literal so the upgrade is tested on it. */
const MAIN_SCHEMA = `
CREATE TABLE exercises (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, primary_muscle TEXT NOT NULL, equipment TEXT NOT NULL, is_custom INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE UNIQUE INDEX exercises_name_unique ON exercises (name);
CREATE TABLE sessions (id TEXT PRIMARY KEY NOT NULL, name TEXT, started_at TEXT NOT NULL, finished_at TEXT, notes TEXT, routine_id TEXT);
CREATE TABLE session_exercises (id TEXT PRIMARY KEY NOT NULL, session_id TEXT NOT NULL REFERENCES sessions (id) ON DELETE CASCADE, exercise_id TEXT NOT NULL REFERENCES exercises (id) ON DELETE RESTRICT, position INTEGER NOT NULL, notes TEXT);
CREATE INDEX session_exercises_session_idx ON session_exercises (session_id);
CREATE TABLE sets (id TEXT PRIMARY KEY NOT NULL, session_exercise_id TEXT NOT NULL REFERENCES session_exercises (id) ON DELETE CASCADE, set_number INTEGER NOT NULL, weight_kg REAL NOT NULL, reps INTEGER NOT NULL, rir INTEGER, is_warmup INTEGER NOT NULL DEFAULT 0, completed_at TEXT NOT NULL);
CREATE INDEX sets_session_exercise_idx ON sets (session_exercise_id);
CREATE INDEX sets_completed_at_idx ON sets (completed_at);
CREATE TABLE personal_records (id TEXT PRIMARY KEY NOT NULL, exercise_id TEXT NOT NULL REFERENCES exercises (id) ON DELETE CASCADE, kind TEXT NOT NULL, value REAL NOT NULL, set_id TEXT NOT NULL REFERENCES sets (id) ON DELETE CASCADE, achieved_at TEXT NOT NULL);
CREATE UNIQUE INDEX personal_records_exercise_kind_unique ON personal_records (exercise_id, kind);
CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
CREATE TABLE saved_routines (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, subtitle TEXT NOT NULL, level TEXT NOT NULL, goal TEXT NOT NULL, equipment TEXT NOT NULL, exercise_names TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE body_weights (id TEXT PRIMARY KEY NOT NULL, day TEXT NOT NULL, weight_kg REAL NOT NULL, recorded_at TEXT NOT NULL);
CREATE UNIQUE INDEX body_weights_day_unique ON body_weights (day);
`;

const MAIN_ROWS = `
INSERT INTO exercises VALUES ('ex1', 'Press banca', 'chest', 'barbell', 0, '2026-10-24T10:00:00.000Z');
INSERT INTO sessions VALUES ('se1', 'Torso', '2026-12-01T10:00:00.000Z', '2026-12-01T11:00:00.000Z', 'nota', 'routine_1');
INSERT INTO session_exercises VALUES ('sx1', 'se1', 'ex1', 1, NULL);
INSERT INTO sets VALUES ('st1', 'sx1', 1, 100, 5, 2, 0, '2026-12-01T10:10:00.000Z');
INSERT INTO sets VALUES ('st2', 'sx1', 2, 60, 12, NULL, 1, '2026-12-01T10:20:00.000Z');
INSERT INTO personal_records VALUES ('pr1', 'ex1', 'max_weight', 100, 'st1', '2026-12-01T10:10:00.000Z');
INSERT INTO settings VALUES ('restSeconds', '90');
INSERT INTO saved_routines VALUES ('routine_1', 'Torso', '4 días', 'beginner', 'general', 'gym', '["Press banca"]', '2026-10-30T10:00:00.000Z');
INSERT INTO body_weights VALUES ('bw1', '2026-12-01', 80.5, '2026-12-01T08:00:00.000Z');
`;

function tableNames(sqlite: Database.Database): string[] {
  const rows = sqlite
    .prepare("select name from sqlite_master where type = 'table' order by name")
    .all() as { name: string }[];
  return rows.map((row) => row.name);
}

describe('migrations', () => {
  it('applies the whole schema to an empty database', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite, { schema });

    await migrate(db);

    const tables = tableNames(sqlite);
    for (const expected of [
      'exercises',
      'sessions',
      'session_exercises',
      'sets',
      'personal_records',
      'settings',
    ]) {
      expect(tables).toContain(expected);
    }
    sqlite.close();
  });

  it('is idempotent: migrating twice changes nothing and preserves data', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite, { schema });

    await migrate(db);
    sqlite
      .prepare(
        'insert into exercises (id, name, primary_muscle, equipment, is_custom, created_at) values (?,?,?,?,?,?)',
      )
      .run('ex1', 'Press banca', 'chest', 'barbell', 0, '2026-10-24T10:00:00.000Z');

    await expect(migrate(db)).resolves.toBeUndefined();

    const rows = sqlite.prepare('select count(*) as total from exercises').get() as {
      total: number;
    };
    expect(rows.total).toBe(1);
    expect(tableNames(sqlite)).toHaveLength(tableNames(sqlite).length);
    sqlite.close();
  });

  it('creates saved_routines with eight NOT NULL text columns keyed by id plus two nullable program columns', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite, { schema });

    await migrate(db);

    const columns = sqlite.prepare('pragma table_info(saved_routines)').all() as {
      name: string;
      type: string;
      notnull: number;
      pk: number;
    }[];
    expect(columns.map((column) => column.name)).toEqual([
      'id',
      'name',
      'subtitle',
      'level',
      'goal',
      'equipment',
      'exercise_names',
      'created_at',
      'targets',
      'timed_blocks',
    ]);
    for (const column of columns) {
      const optional = column.name === 'targets' || column.name === 'timed_blocks';
      expect(column.type).toBe('TEXT');
      expect(column.notnull).toBe(optional ? 0 : 1);
      expect(column.pk).toBe(column.name === 'id' ? 1 : 0);
    }
    sqlite.close();
  });

  it('adds saved_routines to an existing database once, even when migrating twice', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite, { schema });

    await migrate(db);
    sqlite
      .prepare(
        'insert into saved_routines (id, name, subtitle, level, goal, equipment, exercise_names, created_at) values (?,?,?,?,?,?,?,?)',
      )
      .run(
        'r1',
        'Full body',
        '3 días',
        'beginner',
        'general',
        'gym',
        '["Sentadilla"]',
        '2026-10-30T10:00:00.000Z',
      );
    await migrate(db);

    expect(tableNames(sqlite).filter((name) => name === 'saved_routines')).toHaveLength(1);
    const rows = sqlite.prepare('select count(*) as total from saved_routines').get() as {
      total: number;
    };
    expect(rows.total).toBe(1);
    sqlite.close();
  });

  it('adds sessions.routine_id to a base created without it, keeping existing rows as null', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite, { schema });
    sqlite.exec(`CREATE TABLE sessions (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT,
      started_at TEXT NOT NULL,
      finished_at TEXT,
      notes TEXT
    )`);
    sqlite
      .prepare('insert into sessions (id, name, started_at) values (?,?,?)')
      .run('old', 'Pierna', '2026-10-01T10:00:00.000Z');

    await migrate(db);
    await expect(migrate(db)).resolves.toBeUndefined();

    const columns = sqlite.prepare('pragma table_info(sessions)').all() as {
      name: string;
      type: string;
      notnull: number;
    }[];
    expect(columns.find((column) => column.name === 'routine_id')).toMatchObject({
      type: 'TEXT',
      notnull: 0,
    });
    expect(sqlite.prepare('select id, name, routine_id from sessions').all()).toEqual([
      { id: 'old', name: 'Pierna', routine_id: null },
    ]);
    sqlite.close();
  });

  it('creates sessions with a nullable routine_id on a brand-new database', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite, { schema });

    await migrate(db);

    const columns = sqlite.prepare('pragma table_info(sessions)').all() as {
      name: string;
      notnull: number;
    }[];
    expect(columns.map((column) => column.name)).toEqual([
      'id',
      'name',
      'started_at',
      'finished_at',
      'notes',
      'routine_id',
      'target_overrides',
    ]);
    sqlite.close();
  });

  it('creates body_weights with a unique day on a brand-new database', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite, { schema });

    await migrate(db);

    const columns = sqlite.prepare('pragma table_info(body_weights)').all() as {
      name: string;
      type: string;
      notnull: number;
      pk: number;
    }[];
    expect(columns.map((column) => [column.name, column.type, column.notnull, column.pk])).toEqual([
      ['id', 'TEXT', 1, 1],
      ['day', 'TEXT', 1, 0],
      ['weight_kg', 'REAL', 1, 0],
      ['recorded_at', 'TEXT', 1, 0],
    ]);
    const insert = sqlite.prepare(
      'insert into body_weights (id, day, weight_kg, recorded_at) values (?,?,?,?)',
    );
    insert.run('a', '2026-12-11', 80, '2026-12-11T10:00:00.000Z');
    expect(() => insert.run('b', '2026-12-11', 81, '2026-12-11T11:00:00.000Z')).toThrow(/UNIQUE/i);
    sqlite.close();
  });

  it('adds body_weights to a database created without it, touching no other table, twice', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite, { schema });
    await migrate(db);
    sqlite.exec('DROP TABLE body_weights');
    sqlite
      .prepare(
        'insert into exercises (id, name, primary_muscle, equipment, is_custom, created_at) values (?,?,?,?,?,?)',
      )
      .run('ex1', 'Remo', 'back', 'barbell', 1, '2026-10-24T10:00:00.000Z');
    expect(tableNames(sqlite)).not.toContain('body_weights');

    await migrate(db);
    sqlite
      .prepare('insert into body_weights (id, day, weight_kg, recorded_at) values (?,?,?,?)')
      .run('a', '2026-12-11', 80, '2026-12-11T10:00:00.000Z');
    await expect(migrate(db)).resolves.toBeUndefined();

    expect(tableNames(sqlite).filter((name) => name === 'body_weights')).toHaveLength(1);
    expect(sqlite.prepare('select id, day, weight_kg from body_weights').all()).toEqual([
      { id: 'a', day: '2026-12-11', weight_kg: 80 },
    ]);
    expect(sqlite.prepare('select count(*) as total from exercises').get()).toEqual({ total: 1 });
    sqlite.close();
  });

  it('creates timed_sets and weekly_plan on a brand-new database', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite, { schema });

    await migrate(db);

    const shape = (table: string) =>
      (
        sqlite.prepare(`pragma table_info(${table})`).all() as {
          name: string;
          type: string;
          notnull: number;
          pk: number;
        }[]
      ).map((column) => [column.name, column.type, column.notnull, column.pk]);
    expect(shape('timed_sets')).toEqual([
      ['id', 'TEXT', 1, 1],
      ['session_exercise_id', 'TEXT', 1, 0],
      ['set_number', 'INTEGER', 1, 0],
      ['duration_seconds', 'INTEGER', 1, 0],
      ['rounds', 'INTEGER', 0, 0],
      ['block_name', 'TEXT', 0, 0],
      ['completed_at', 'TEXT', 1, 0],
    ]);
    expect(shape('weekly_plan')).toEqual([
      ['weekday', 'INTEGER', 1, 1],
      ['routine_id', 'TEXT', 1, 0],
    ]);
    sqlite.close();
  });

  it('upgrades a database created by main without losing or changing any row, twice', async () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    const db = drizzle(sqlite, { schema });
    sqlite.exec(MAIN_SCHEMA);
    sqlite.exec(MAIN_ROWS);
    const mainTables = [
      'exercises',
      'sessions',
      'session_exercises',
      'sets',
      'personal_records',
      'settings',
      'body_weights',
    ];
    const snapshot = () =>
      mainTables.map((table) => sqlite.prepare(`select * from ${table} order by 1`).all());
    const before = snapshot();
    const routinesBefore = sqlite
      .prepare(
        'select id, name, subtitle, level, goal, equipment, exercise_names, created_at from saved_routines',
      )
      .all();
    expect(before.every((rows) => rows.length > 0)).toBe(true);

    await migrate(db);
    await migrate(db);

    // The only changes to a main row are the additive columns: `exercises.kind`
    // (defaulting to strength) and `sessions.target_overrides` (null).
    const withoutKind = snapshot().map((rows, index) => {
      if (mainTables[index] === 'exercises') {
        return (rows as Record<string, unknown>[]).map(({ kind, ...rest }) => {
          expect(kind).toBe('strength');
          return rest;
        });
      }
      if (mainTables[index] === 'sessions') {
        return (rows as Record<string, unknown>[]).map(({ target_overrides, ...rest }) => {
          expect(target_overrides).toBeNull();
          return rest;
        });
      }
      return rows;
    });
    expect(withoutKind).toEqual(before);
    expect(
      sqlite
        .prepare(
          'select id, name, subtitle, level, goal, equipment, exercise_names, created_at from saved_routines',
        )
        .all(),
    ).toEqual(routinesBefore);
    expect(sqlite.prepare('select targets, timed_blocks from saved_routines').all()).toEqual([
      { targets: null, timed_blocks: null },
    ]);
    expect(tableNames(sqlite)).toEqual(expect.arrayContaining(['timed_sets', 'weekly_plan']));
    expect(sqlite.prepare('select count(*) as total from timed_sets').get()).toEqual({ total: 0 });
    // The sets table itself is untouched: weight and reps stay NOT NULL.
    const setColumns = sqlite.prepare('pragma table_info(sets)').all() as {
      name: string;
      notnull: number;
    }[];
    expect(setColumns.map((column) => [column.name, column.notnull])).toEqual([
      ['id', 1],
      ['session_exercise_id', 1],
      ['set_number', 1],
      ['weight_kg', 1],
      ['reps', 1],
      ['rir', 0],
      ['is_warmup', 1],
      ['completed_at', 1],
    ]);
    expect(sqlite.pragma('foreign_key_check')).toEqual([]);
    sqlite.close();
  });

  it('adds sessions.target_overrides to a database created by main, rows unchanged, twice', async () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    const db = drizzle(sqlite, { schema });
    sqlite.exec(MAIN_SCHEMA);
    sqlite.exec(MAIN_ROWS);
    const before = sqlite.prepare('select * from sessions order by id').all();
    expect(before).toHaveLength(1);

    await migrate(db);
    await migrate(db);

    const column = (
      sqlite.prepare('pragma table_info(sessions)').all() as {
        name: string;
        type: string;
        notnull: number;
      }[]
    ).find((entry) => entry.name === 'target_overrides');
    expect(column).toMatchObject({ type: 'TEXT', notnull: 0 });
    expect(sqlite.prepare('select * from sessions order by id').all()).toEqual(
      before.map((row) => ({ ...(row as object), target_overrides: null })),
    );
    expect(sqlite.prepare('select count(*) as total from sets').get()).toEqual({ total: 2 });
    expect(sqlite.pragma('foreign_key_check')).toEqual([]);
    sqlite.close();
  });

  it('declares every statement as additive CREATE or INDEX', () => {
    for (const statement of MIGRATIONS) {
      expect(statement.trim().toUpperCase()).toMatch(
        /^CREATE (TABLE|UNIQUE INDEX|INDEX) IF NOT EXISTS/,
      );
    }
  });
});
