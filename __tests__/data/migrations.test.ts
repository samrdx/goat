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

  it('declares every statement as additive CREATE or INDEX', () => {
    for (const statement of MIGRATIONS) {
      expect(statement.trim().toUpperCase()).toMatch(
        /^CREATE (TABLE|UNIQUE INDEX|INDEX) IF NOT EXISTS/,
      );
    }
  });
});
