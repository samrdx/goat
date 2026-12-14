import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import { buildBackup, importBackup, parseBackup } from '@/data/backup';
import { migrate } from '@/data/db';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import * as schema from '@/data/schema';
import { PLAN_EXERCISE_ALIASES, SEED_EXERCISES, seedExercises } from '@/data/seed/exercises';
import { createTestDatabase } from './test-db';

/** How many movements `main` seeded before the weekly plan; their ids and order are frozen. */
const MAIN_SEED_COUNT = 60;

/** Every exercise named by the owner's plan (S2), by exact catalogue name. */
const PLAN_EXACT_NAMES = [
  'Press banca',
  'Press plano con mancuernas',
  'Dominadas',
  'Jalón al pecho',
  'Press militar con mancuernas',
  'Remo con barra',
  'Remo en polea baja',
  'Curl con barra',
  'Fondos en paralelas',
  'Extensión de tríceps en polea',
  'Kettlebell swing',
  'Mountain climbers',
  'Prensa 45',
  'Peso muerto rumano',
  'Zancadas caminando',
  'Extensión de cuádriceps',
  'Plancha con peso',
  'Plancha RKC',
  'Elevación de piernas colgado',
  'Elevaciones laterales',
  'Face pull',
  'Curl martillo',
  'Press francés',
  'Burpees',
  'Battle ropes',
  'Jumping jacks',
  'Sentadilla goblet',
  'Flexiones',
  'Remo con mancuerna',
  'Remo en T',
  'Press inclinado con mancuernas',
  'Jalón al pecho agarre neutro',
  'Peck deck',
  'Aperturas en polea',
  'Curl inclinado',
  'Patada de tríceps en polea',
  'Rueda abdominal',
  'Rollout con barra',
  'Crunch en polea alta',
  'Peso muerto convencional',
  'Peso muerto con barra hexagonal',
  'Sentadilla búlgara',
  'Curl femoral acostado',
  'Curl femoral sentado',
  'Hip thrust',
  'Elevación de gemelos de pie',
  'Elevación de gemelos sentado',
  'Caminadora',
];

const TIMED_NAMES = [
  'Kettlebell swing',
  'Mountain climbers',
  'Burpees',
  'Battle ropes',
  'Jumping jacks',
  'Caminadora',
  'Plancha con peso',
  'Plancha RKC',
];

const names = () => new Set(SEED_EXERCISES.map((exercise) => exercise.name));

describe('weekly plan catalogue', () => {
  it('has every exercise of the plan by exact name', () => {
    const catalogue = names();
    expect(PLAN_EXACT_NAMES.filter((name) => !catalogue.has(name))).toEqual([]);
  });

  it('maps every other wording of the plan to an existing catalogue name', () => {
    const catalogue = names();
    expect(Object.keys(PLAN_EXERCISE_ALIASES).length).toBeGreaterThan(0);
    for (const [wording, target] of Object.entries(PLAN_EXERCISE_ALIASES)) {
      expect({ wording, exists: catalogue.has(target) }).toEqual({ wording, exists: true });
      expect(catalogue.has(wording)).toBe(false);
    }
  });

  it('keeps the first sixty movements and appends the new ones after them without duplicates', () => {
    expect(SEED_EXERCISES.length).toBeGreaterThan(MAIN_SEED_COUNT);
    expect(SEED_EXERCISES[0]?.name).toBe('Press banca');
    expect(SEED_EXERCISES[MAIN_SEED_COUNT - 1]?.name).toBe('Paseo del granjero');
    expect(SEED_EXERCISES[MAIN_SEED_COUNT]?.name).toBe('Press militar con mancuernas');
    expect(names().size).toBe(SEED_EXERCISES.length);
  });

  it('marks the interval and treadmill exercises as timed and every other one as strength', () => {
    const timed = SEED_EXERCISES.filter((exercise) => exercise.kind === 'timed').map(
      (exercise) => exercise.name,
    );
    expect([...timed].sort()).toEqual([...TIMED_NAMES].sort());
    for (const exercise of SEED_EXERCISES) {
      expect([undefined, 'strength', 'timed']).toContain(exercise.kind);
    }
  });

  it('stores kind on seeded rows and returns it through the repository', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedExercises(db);
    const repository = createExerciseRepository(db);

    const [swing] = await repository.searchByQuery('Kettlebell swing');
    const [press] = await repository.searchByQuery('Press banca');

    expect(swing).toMatchObject({ name: 'Kettlebell swing', kind: 'timed', isCustom: false });
    expect(press?.kind).toBe('strength');
    sqlite.close();
  });

  it('creates custom exercises as strength by default and timed on request', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createExerciseRepository(db);

    const strength = await repository.createCustom({
      name: 'Remo',
      primaryMuscle: 'back',
      equipment: 'barbell',
    });
    const timed = await repository.createCustom({
      name: 'Bici',
      primaryMuscle: 'quads',
      equipment: 'machine',
      kind: 'timed',
    });

    expect(strength.kind).toBe('strength');
    expect(timed.kind).toBe('timed');
    expect((await repository.getById(timed.id))?.kind).toBe('timed');
    sqlite.close();
  });

  it('adds the new rows to a database seeded by main without touching existing ones', async () => {
    // A database as `main` left it: the old exercises table (no kind column) with the
    // sixty seed rows, one of them edited by hand to prove it is not overwritten.
    const sqlite = new Database(':memory:');
    sqlite.exec(
      `CREATE TABLE exercises (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, primary_muscle TEXT NOT NULL, equipment TEXT NOT NULL, is_custom INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
       CREATE UNIQUE INDEX exercises_name_unique ON exercises (name);`,
    );
    const insert = sqlite.prepare('insert into exercises values (?,?,?,?,?,?)');
    for (const [index, exercise] of SEED_EXERCISES.slice(0, MAIN_SEED_COUNT).entries()) {
      insert.run(
        `seed_${String(index + 1).padStart(3, '0')}`,
        exercise.name,
        exercise.primaryMuscle,
        exercise.name === 'Press banca' ? 'other' : exercise.equipment,
        0,
        '2026-10-24T10:00:00.000Z',
      );
    }
    insert.run('ex_custom', 'Mi ejercicio', 'chest', 'cable', 1, '2026-11-01T10:00:00.000Z');
    const db = drizzle(sqlite, { schema });

    await migrate(db);
    const inserted = await seedExercises(db);

    expect(inserted).toBe(SEED_EXERCISES.length - MAIN_SEED_COUNT);
    const rows = sqlite.prepare('select * from exercises order by id').all() as {
      id: string;
      name: string;
      equipment: string;
      kind: string;
      created_at: string;
    }[];
    expect(rows).toHaveLength(SEED_EXERCISES.length + 1);
    const press = rows.find((row) => row.id === 'seed_001');
    expect(press).toMatchObject({
      name: 'Press banca',
      equipment: 'other',
      kind: 'strength',
      created_at: '2026-10-24T10:00:00.000Z',
    });
    expect(rows.find((row) => row.id === 'ex_custom')?.kind).toBe('strength');
    expect(rows.find((row) => row.id === 'seed_061')?.name).toBe('Press militar con mancuernas');
    expect(rows.find((row) => row.name === 'Caminadora')).toMatchObject({ kind: 'timed' });
    await expect(seedExercises(db)).resolves.toBe(0);
    sqlite.close();
  });

  it('adds the kind column once to an existing exercises table, keeping rows as strength', async () => {
    const sqlite = new Database(':memory:');
    sqlite.exec(
      `CREATE TABLE exercises (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, primary_muscle TEXT NOT NULL, equipment TEXT NOT NULL, is_custom INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
       INSERT INTO exercises VALUES ('ex1', 'Press banca', 'chest', 'barbell', 0, '2026-10-24T10:00:00.000Z');`,
    );
    const db = drizzle(sqlite, { schema });

    await migrate(db);
    await expect(migrate(db)).resolves.toBeUndefined();

    const columns = sqlite.prepare('pragma table_info(exercises)').all() as {
      name: string;
      type: string;
      notnull: number;
      dflt_value: string | null;
    }[];
    expect(columns.find((column) => column.name === 'kind')).toMatchObject({
      type: 'TEXT',
      notnull: 1,
      dflt_value: "'strength'",
    });
    expect(sqlite.prepare('select id, name, kind from exercises').all()).toEqual([
      { id: 'ex1', name: 'Press banca', kind: 'strength' },
    ]);
    sqlite.close();
  });

  it('round-trips kind through a backup and imports older files as strength', async () => {
    const source = await createTestDatabase();
    await seedExercises(source.db);
    const backup = await buildBackup(source.db);
    source.sqlite.close();

    const target = await createTestDatabase();
    await importBackup(target.db, parseBackup(JSON.stringify(backup)));
    const [caminadora] = await createExerciseRepository(target.db).searchByQuery('Caminadora');
    expect(caminadora?.kind).toBe('timed');

    const legacy = {
      app: 'goat' as const,
      version: 3,
      exportedAt: '2026-10-01T10:00:00.000Z',
      tables: {
        exercises: [
          {
            id: 'ex1',
            name: 'Remo',
            primaryMuscle: 'back',
            equipment: 'barbell',
            isCustom: true,
            createdAt: '2026-10-01T09:00:00.000Z',
          },
          {
            id: 'ex2',
            name: 'Bici',
            primaryMuscle: 'quads',
            equipment: 'machine',
            kind: 'timed',
            isCustom: true,
            createdAt: '2026-10-01T09:00:00.000Z',
          },
        ],
        sessions: [],
        sessionExercises: [],
        sets: [],
        personalRecords: [],
        settings: [],
      },
    };
    await importBackup(target.db, parseBackup(JSON.stringify(legacy)));
    const restored = await createExerciseRepository(target.db).listAll();
    expect(restored.map((exercise) => [exercise.name, exercise.kind])).toEqual([
      ['Bici', 'timed'],
      ['Remo', 'strength'],
    ]);
    target.sqlite.close();
  });

  it('rejects a backup with an unknown exercise kind and leaves the data untouched', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createExerciseRepository(db);
    await repository.createCustom({ name: 'Remo', primaryMuscle: 'back', equipment: 'barbell' });
    const bad = {
      app: 'goat' as const,
      version: 4,
      exportedAt: '2026-10-01T10:00:00.000Z',
      tables: {
        exercises: [
          {
            id: 'ex1',
            name: 'Raro',
            primaryMuscle: 'back',
            equipment: 'barbell',
            kind: 'cardio',
            isCustom: true,
            createdAt: '2026-10-01T09:00:00.000Z',
          },
        ],
        sessions: [],
        sessionExercises: [],
        sets: [],
        personalRecords: [],
        settings: [],
      },
    };

    await expect(importBackup(db, parseBackup(JSON.stringify(bad)))).rejects.toThrow(
      'El respaldo tiene un ejercicio inválido.',
    );

    expect((await repository.listAll()).map((exercise) => exercise.name)).toEqual(['Remo']);
    sqlite.close();
  });
});
