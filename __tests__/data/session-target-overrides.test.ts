import { buildBackup, importBackup, parseBackup } from '@/data/backup';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createPrRepository } from '@/data/repositories/pr.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { sessions } from '@/data/schema';
import type { RoutineExerciseTarget } from '@/domain/routine';
import { createTestDatabase } from './test-db';

function target(
  exerciseName: string,
  patch: Partial<RoutineExerciseTarget> = {},
): RoutineExerciseTarget {
  return {
    exerciseName,
    sets: 3,
    reps: { min: 8, max: 12 },
    seconds: null,
    perLeg: false,
    supersetGroup: null,
    alternatives: [],
    ...patch,
  };
}

async function setup() {
  const { db, sqlite } = await createTestDatabase();
  return { db, sqlite, repository: createSessionRepository(db) };
}

describe('session target overrides', () => {
  it('hydrates an empty object for a new session on every read path', async () => {
    const { repository, sqlite } = await setup();
    const started = await repository.startSession();

    expect(started.targetOverrides).toEqual({});
    await expect(repository.getById(started.id)).resolves.toMatchObject({ targetOverrides: {} });
    await expect(repository.listOpenSessions(5)).resolves.toMatchObject([{ targetOverrides: {} }]);
    sqlite.close();
  });

  it('stores an override for one session only and every read path returns it', async () => {
    const { repository, sqlite } = await setup();
    const mine = await repository.startSession();
    const other = await repository.startSession();
    const lowered = target('Press banca');

    await expect(
      repository.setTargetOverride(mine.id, 'Press banca', lowered),
    ).resolves.toBeUndefined();

    await expect(repository.getById(mine.id)).resolves.toMatchObject({
      targetOverrides: { 'Press banca': lowered },
    });
    await expect(repository.getById(other.id)).resolves.toMatchObject({ targetOverrides: {} });
    await expect(repository.listSessionsStartedBetween('0000', '9999')).resolves.toHaveLength(2);
    const [open] = (await repository.listOpenSessions(5)).filter((row) => row.id === mine.id);
    expect(open?.targetOverrides).toEqual({ 'Press banca': lowered });
    sqlite.close();
  });

  it('keeps the per-leg flag and stores a timed target', async () => {
    const { repository, sqlite } = await setup();
    const started = await repository.startSession();
    const lunges = target('Zancadas', { sets: 3, reps: { min: 10, max: 10 }, perLeg: true });
    const plank = target('Plancha', { sets: 3, reps: null, seconds: 45 });

    await repository.setTargetOverride(started.id, 'Zancadas', lunges);
    await repository.setTargetOverride(started.id, 'Plancha', plank);

    const stored = await repository.getById(started.id);
    expect(stored?.targetOverrides).toEqual({ Zancadas: lunges, Plancha: plank });
    expect(stored?.targetOverrides.Zancadas?.perLeg).toBe(true);
    sqlite.close();
  });

  it('replaces the previous override of the same exercise, by normalized name', async () => {
    const { repository, sqlite } = await setup();
    const started = await repository.startSession();

    await repository.setTargetOverride(started.id, 'Press banca', target('Press banca'));
    const raised = target('press BANCA', { sets: 5 });
    await repository.setTargetOverride(started.id, 'press BANCA', raised);

    const stored = await repository.getById(started.id);
    expect(Object.values(stored?.targetOverrides ?? {})).toEqual([raised]);
    sqlite.close();
  });

  it('clears one override with null and leaves the others', async () => {
    const { repository, sqlite } = await setup();
    const started = await repository.startSession();
    await repository.setTargetOverride(started.id, 'Press banca', target('Press banca'));
    await repository.setTargetOverride(started.id, 'Dominadas', target('Dominadas'));

    await repository.setTargetOverride(started.id, 'press banca', null);

    const stored = await repository.getById(started.id);
    expect(Object.keys(stored?.targetOverrides ?? {})).toEqual(['Dominadas']);
    await repository.setTargetOverride(started.id, 'Dominadas', null);
    await expect(repository.getById(started.id)).resolves.toMatchObject({ targetOverrides: {} });
    sqlite.close();
  });

  it('clearing an override that was never set is not an error and changes nothing', async () => {
    const { db, repository, sqlite } = await setup();
    const started = await repository.startSession();

    await expect(
      repository.setTargetOverride(started.id, 'Press banca', null),
    ).resolves.toBeUndefined();

    const rows = await db.select().from(sessions);
    expect(rows[0]?.targetOverrides).toBeNull();
    sqlite.close();
  });

  it('rejects an unknown session and stores nothing', async () => {
    const { db, repository, sqlite } = await setup();
    const started = await repository.startSession();

    await expect(
      repository.setTargetOverride('missing', 'Press banca', target('Press banca')),
    ).rejects.toThrow('Unknown session: missing');
    await expect(repository.setTargetOverride('missing', 'Press banca', null)).rejects.toThrow(
      'Unknown session: missing',
    );

    expect(await db.select().from(sessions)).toEqual([
      expect.objectContaining({ id: started.id, targetOverrides: null }),
    ]);
    sqlite.close();
  });

  it.each([
    ['zero sets', 'Press banca', target('Press banca', { sets: 0 })],
    ['reps and seconds together', 'Press banca', target('Press banca', { seconds: 30 })],
    ['neither reps nor seconds', 'Press banca', target('Press banca', { reps: null })],
    [
      'a reps range with min above max',
      'Press banca',
      target('Press banca', { reps: { min: 12, max: 8 } }),
    ],
    ['a blank exercise name', ' ', target(' ')],
    ['a target for another exercise', 'Press banca', target('Dominadas')],
  ])('rejects an invalid target (%s) and changes nothing', async (_label, name, invalid) => {
    const { repository, sqlite } = await setup();
    const started = await repository.startSession();
    const kept = target('Remo con barra');
    await repository.setTargetOverride(started.id, 'Remo con barra', kept);

    await expect(repository.setTargetOverride(started.id, name, invalid)).rejects.toThrow(
      'El objetivo de la sesión no es válido.',
    );

    await expect(repository.getById(started.id)).resolves.toMatchObject({
      targetOverrides: { 'Remo con barra': kept },
    });
    sqlite.close();
  });

  it('reads a corrupt stored cell as no overrides instead of failing the session', async () => {
    const { db, repository, sqlite } = await setup();
    const started = await repository.startSession();
    sqlite.prepare('update sessions set target_overrides = ?').run('{bad');

    await expect(repository.getById(started.id)).resolves.toMatchObject({ targetOverrides: {} });
    expect(await db.select().from(sessions)).toHaveLength(1);
    sqlite.close();
  });

  it('does not carry overrides into a repeated session', async () => {
    const { repository, sqlite } = await setup();
    const started = await repository.startSession();
    await repository.setTargetOverride(started.id, 'Press banca', target('Press banca'));
    await repository.completeSession(started.id);

    const repeated = await repository.repeatSession(started.id);

    expect(repeated.targetOverrides).toEqual({});
    sqlite.close();
  });
});

describe('backup v5: session target overrides', () => {
  async function seeded() {
    const source = await setup();
    const started = await source.repository.startSession();
    await source.repository.setTargetOverride(started.id, 'Press banca', target('Press banca'));
    const backup = await buildBackup(source.db);
    const hydrated = await source.repository.getById(started.id);
    return { ...source, backup, hydrated, started };
  }

  it('exports version 5 with the overrides and restores them through a JSON round trip', async () => {
    const { sqlite, backup, hydrated } = await seeded();
    sqlite.close();
    expect(backup.version).toBe(5);

    const targetDb = await setup();
    await importBackup(targetDb.db, parseBackup(JSON.stringify(backup)));

    await expect(targetDb.repository.getById(hydrated?.id ?? '')).resolves.toEqual(hydrated);
    expect(hydrated?.targetOverrides).toEqual({ 'Press banca': target('Press banca') });
    targetDb.sqlite.close();
  });

  it.each([1, 2, 3, 4])(
    'imports a version %i file with sessions and no overrides',
    async (version) => {
      const targetDb = await setup();
      const legacy = JSON.stringify({
        app: 'goat',
        version,
        exportedAt: '2026-10-01T10:00:00.000Z',
        tables: {
          exercises: [],
          sessions: [
            {
              id: 'se_old',
              name: null,
              startedAt: '2026-10-01T10:00:00.000Z',
              finishedAt: '2026-10-01T11:00:00.000Z',
              notes: null,
              routineId: null,
            },
          ],
          sessionExercises: [],
          sets: [],
          personalRecords: [],
          settings: [],
        },
      });

      await expect(importBackup(targetDb.db, parseBackup(legacy))).resolves.toBeUndefined();

      await expect(targetDb.repository.getById('se_old')).resolves.toMatchObject({
        id: 'se_old',
        targetOverrides: {},
      });
      targetDb.sqlite.close();
    },
  );

  it('rejects a version 6 file with the existing error', () => {
    expect(() => parseBackup('{"app":"goat","version":6,"tables":{}}')).toThrow(
      'El respaldo es de una versión más nueva de la app.',
    );
  });

  it.each([
    ['corrupt JSON', '{bad'],
    ['an array', '[]'],
    ['an invalid target', JSON.stringify({ 'Press banca': target('Press banca', { sets: 0 }) })],
    ['a non-string cell', 7],
  ])('rejects a file with overrides that are %s and changes nothing', async (_label, cell) => {
    const { db, sqlite, backup } = await seeded();
    const before = JSON.stringify((await buildBackup(db)).tables);
    const [row] = backup.tables.sessions as object[];
    const bad = {
      ...backup,
      tables: { ...backup.tables, sessions: [{ ...row, targetOverrides: cell }] },
    };

    await expect(importBackup(db, bad)).rejects.toThrow(
      'El respaldo tiene objetivos de sesión inválidos.',
    );

    expect(JSON.stringify((await buildBackup(db)).tables)).toBe(before);
    sqlite.close();
  });
});

describe('deleteSet and personal records', () => {
  async function withFinishedBest() {
    const { db, sqlite, repository } = await setup();
    const exercises = createExerciseRepository(db);
    const press = await exercises.createCustom({
      name: 'Press banca',
      primaryMuscle: 'chest',
      equipment: 'barbell',
    });
    const prs = createPrRepository(db);

    const older = await repository.startSession();
    const olderEx = await repository.addExerciseToSession(older.id, press.id);
    const olderSet = await repository.logSet({
      sessionExerciseId: olderEx.id,
      weightKg: 80,
      reps: 6,
    });
    await repository.completeSession(older.id);
    await prs.recomputeForSession(older.id);

    const newer = await repository.startSession();
    const newerEx = await repository.addExerciseToSession(newer.id, press.id);
    const best = await repository.logSet({ sessionExerciseId: newerEx.id, weightKg: 100, reps: 8 });
    await repository.completeSession(newer.id);
    await prs.recomputeForSession(newer.id);

    return { db, sqlite, repository, prs, press, olderSet, best };
  }

  it('falls back to the previous best when the only set behind a record is deleted', async () => {
    const { sqlite, repository, prs, press, olderSet, best } = await withFinishedBest();
    const before = await prs.listByExercise(press.id);
    expect(before.find((record) => record.kind === 'max_weight')).toMatchObject({
      value: 100,
      setId: best.id,
    });

    await repository.deleteSet(best.id);

    const after = await prs.listByExercise(press.id);
    expect(after).toHaveLength(3);
    expect(after.every((record) => record.setId === olderSet.id)).toBe(true);
    expect(after.find((record) => record.kind === 'max_weight')?.value).toBe(80);
    expect(after.find((record) => record.kind === 'max_reps_at_weight')?.value).toBe(6);
    sqlite.close();
  });

  it('leaves no record when the deleted set was the only working set', async () => {
    const { sqlite, repository, prs, press, olderSet, best } = await withFinishedBest();
    await repository.deleteSet(olderSet.id);
    await repository.deleteSet(best.id);

    await expect(prs.listByExercise(press.id)).resolves.toEqual([]);
    sqlite.close();
  });

  it('keeps every record when a set that holds none is deleted', async () => {
    const { sqlite, repository, prs, press, best } = await withFinishedBest();
    const extra = await repository.getById((await repository.listFinishedSessions(1))[0]?.id ?? '');
    const sx = extra?.exercises[0]?.id ?? '';
    const lighter = await repository.logSet({ sessionExerciseId: sx, weightKg: 40, reps: 3 });
    const before = await prs.listByExercise(press.id);

    await repository.deleteSet(lighter.id);

    await expect(prs.listByExercise(press.id)).resolves.toEqual(before);
    expect(before.find((record) => record.kind === 'max_weight')?.setId).toBe(best.id);
    sqlite.close();
  });

  it('removes a set of an open session without touching any record', async () => {
    const { sqlite, repository, prs, press } = await withFinishedBest();
    const before = await prs.listByExercise(press.id);
    const open = await repository.startSession();
    const sx = await repository.addExerciseToSession(open.id, press.id);
    const set = await repository.logSet({ sessionExerciseId: sx.id, weightKg: 200, reps: 1 });

    await repository.deleteSet(set.id);

    await expect(prs.listByExercise(press.id)).resolves.toEqual(before);
    const reread = await repository.getById(open.id);
    expect(reread?.exercises[0]?.sets).toEqual([]);
    sqlite.close();
  });

  it('treats an unknown set id as a no-op', async () => {
    const { sqlite, repository, prs, press } = await withFinishedBest();
    const before = await prs.listByExercise(press.id);

    await expect(repository.deleteSet('missing')).resolves.toBeUndefined();

    await expect(prs.listByExercise(press.id)).resolves.toEqual(before);
    sqlite.close();
  });
});
