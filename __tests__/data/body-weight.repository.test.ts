import { createBodyWeightRepository } from '@/data/repositories/body-weight.repository.impl';
import { createTestDatabase } from './test-db';

const DAY_ERROR = 'El día debe tener el formato AAAA-MM-DD.';
const WEIGHT_ERROR = 'El peso debe estar entre 20 y 400 kg.';

async function setup() {
  const { db, sqlite } = await createTestDatabase();
  return { repository: createBodyWeightRepository(db), sqlite };
}

function rowCount(sqlite: { prepare: (sql: string) => { get: () => unknown } }): number {
  return (sqlite.prepare('select count(*) as total from body_weights').get() as { total: number })
    .total;
}

describe('body weight repository', () => {
  it('records a weight and returns the stored value', async () => {
    const { repository, sqlite } = await setup();

    const stored = await repository.record('2026-12-11', 82.4);

    expect(stored).toEqual({
      id: expect.any(String),
      day: '2026-12-11',
      weightKg: 82.4,
      recordedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/),
    });
    await expect(repository.latest()).resolves.toEqual(stored);
    sqlite.close();
  });

  it('replaces the value when the same day is recorded again', async () => {
    const { repository, sqlite } = await setup();
    await repository.record('2026-12-11', 82.4);

    const replaced = await repository.record('2026-12-11', 81.9);

    expect(replaced).toMatchObject({ day: '2026-12-11', weightKg: 81.9 });
    expect(rowCount(sqlite)).toBe(1);
    await expect(repository.listBetween('2026-12-11', '2026-12-11')).resolves.toEqual([replaced]);
    sqlite.close();
  });

  it('accepts the boundaries 20 and 400 kg', async () => {
    const { repository, sqlite } = await setup();

    await expect(repository.record('2026-12-01', 20)).resolves.toMatchObject({ weightKg: 20 });
    await expect(repository.record('2026-12-02', 400)).resolves.toMatchObject({ weightKg: 400 });
    sqlite.close();
  });

  it.each([19.99, 400.01, 0, -5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects the weight %p with a Spanish error and changes nothing',
    async (weight) => {
      const { repository, sqlite } = await setup();
      const before = await repository.record('2026-12-11', 80);

      await expect(repository.record('2026-12-11', weight)).rejects.toThrow(WEIGHT_ERROR);
      await expect(repository.record('2026-12-12', weight)).rejects.toThrow(WEIGHT_ERROR);

      expect(rowCount(sqlite)).toBe(1);
      await expect(repository.latest()).resolves.toEqual(before);
      sqlite.close();
    },
  );

  it.each([
    '',
    '2026-1-5',
    '2026/12/11',
    '11-12-2026',
    '2026-13-01',
    '2026-02-30',
    'hoy',
    '2026-12-11T10:00',
  ])('rejects the malformed day %p with a Spanish error and changes nothing', async (day) => {
    const { repository, sqlite } = await setup();
    const before = await repository.record('2026-12-11', 80);

    await expect(repository.record(day, 75)).rejects.toThrow(DAY_ERROR);

    expect(rowCount(sqlite)).toBe(1);
    await expect(repository.latest()).resolves.toEqual(before);
    sqlite.close();
  });

  it('lists an inclusive range, oldest first', async () => {
    const { repository, sqlite } = await setup();
    await repository.record('2026-12-05', 83);
    await repository.record('2026-12-01', 84);
    await repository.record('2026-12-03', 83.5);
    await repository.record('2026-12-10', 82);
    await repository.record('2026-11-30', 85);

    const range = await repository.listBetween('2026-12-01', '2026-12-05');

    expect(range.map((entry) => entry.day)).toEqual(['2026-12-01', '2026-12-03', '2026-12-05']);
    await expect(repository.listBetween('2026-12-04', '2026-12-04')).resolves.toEqual([]);
    await expect(repository.listBetween('2026-12-10', '2026-12-01')).resolves.toEqual([]);
    sqlite.close();
  });

  it('returns null from latest when nothing is recorded, then the newest day', async () => {
    const { repository, sqlite } = await setup();
    await expect(repository.latest()).resolves.toBeNull();

    await repository.record('2026-12-05', 83);
    await repository.record('2026-12-09', 82);
    await repository.record('2026-12-07', 82.5);

    await expect(repository.latest()).resolves.toMatchObject({ day: '2026-12-09', weightKg: 82 });
    sqlite.close();
  });

  it('removes a day, and removing a missing day is a no-op', async () => {
    const { repository, sqlite } = await setup();
    await repository.record('2026-12-05', 83);
    await repository.record('2026-12-06', 82.5);

    await expect(repository.remove('2026-12-05')).resolves.toBeUndefined();
    expect(await repository.listBetween('2026-12-01', '2026-12-31')).toHaveLength(1);

    await expect(repository.remove('2026-12-05')).resolves.toBeUndefined();
    await expect(repository.remove('2030-01-01')).resolves.toBeUndefined();
    expect(rowCount(sqlite)).toBe(1);
    await expect(repository.latest()).resolves.toMatchObject({ day: '2026-12-06' });
    sqlite.close();
  });
});
