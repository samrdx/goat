import { eq } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { settings } from '@/data/schema';
import { normalizeRestSeconds, parseStoredRestSeconds } from '@/domain/rest';
import type { SettingsRepository } from './settings.repository';

export const DEFAULT_REST_SECONDS_KEY = 'default_rest_seconds';

export function createSettingsRepository(db: Database): SettingsRepository {
  return {
    async getDefaultRestSeconds() {
      const rows = await db
        .select({ value: settings.value })
        .from(settings)
        .where(eq(settings.key, DEFAULT_REST_SECONDS_KEY))
        .limit(1);

      return parseStoredRestSeconds(rows[0]?.value);
    },

    async setDefaultRestSeconds(seconds) {
      const value = String(normalizeRestSeconds(seconds));

      await db
        .insert(settings)
        .values({ key: DEFAULT_REST_SECONDS_KEY, value })
        .onConflictDoUpdate({ target: settings.key, set: { value } });
    },
  };
}
