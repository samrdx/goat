import {
  createSettingsRepository,
  DEFAULT_REST_SECONDS_KEY,
} from '@/data/repositories/settings.repository.impl';
import { settings } from '@/data/schema';
import { DEFAULT_REST_SECONDS } from '@/domain/rest';
import { createTestDatabase } from './test-db';

describe('settings repository', () => {
  it('returns the 90 second default before anything is stored', async () => {
    const { db } = await createTestDatabase();
    const repository = createSettingsRepository(db);

    await expect(repository.getDefaultRestSeconds()).resolves.toBe(DEFAULT_REST_SECONDS);
  });

  it('round-trips a stored rest duration', async () => {
    const { db } = await createTestDatabase();
    const repository = createSettingsRepository(db);

    await repository.setDefaultRestSeconds(120);

    await expect(repository.getDefaultRestSeconds()).resolves.toBe(120);
  });

  it('upserts instead of duplicating the row', async () => {
    const { db } = await createTestDatabase();
    const repository = createSettingsRepository(db);

    await repository.setDefaultRestSeconds(120);
    await repository.setDefaultRestSeconds(180);

    const rows = await db.select().from(settings);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.value).toBe('180');
    await expect(repository.getDefaultRestSeconds()).resolves.toBe(180);
  });

  it('normalizes an off-grid write before storing it', async () => {
    const { db } = await createTestDatabase();
    const repository = createSettingsRepository(db);

    await repository.setDefaultRestSeconds(100);

    await expect(repository.getDefaultRestSeconds()).resolves.toBe(105);
  });

  it('falls back to the default for a malformed stored row', async () => {
    const { db } = await createTestDatabase();
    await db.insert(settings).values({ key: DEFAULT_REST_SECONDS_KEY, value: 'not-a-number' });
    const repository = createSettingsRepository(db);

    await expect(repository.getDefaultRestSeconds()).resolves.toBe(DEFAULT_REST_SECONDS);
  });
});
