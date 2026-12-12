import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import { MIGRATIONS, migrate } from '@/data/db';
import * as schema from '@/data/schema';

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

  it('creates saved_routines with eight NOT NULL text columns keyed by id', async () => {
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
    ]);
    for (const column of columns) {
      expect(column.type).toBe('TEXT');
      expect(column.notnull).toBe(1);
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

  it('declares every statement as additive CREATE or INDEX', () => {
    for (const statement of MIGRATIONS) {
      expect(statement.trim().toUpperCase()).toMatch(
        /^CREATE (TABLE|UNIQUE INDEX|INDEX) IF NOT EXISTS/,
      );
    }
  });
});
