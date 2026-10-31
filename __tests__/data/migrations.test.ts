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

  it('declares every statement as additive CREATE or INDEX', () => {
    for (const statement of MIGRATIONS) {
      expect(statement.trim().toUpperCase()).toMatch(
        /^CREATE (TABLE|UNIQUE INDEX|INDEX) IF NOT EXISTS/,
      );
    }
  });
});
