import { drizzle } from 'drizzle-orm/sqlite-proxy';

import type { Database } from '@/data/db';
import { migrate } from '@/data/db';
import * as schema from '@/data/schema';
import { seedExercises } from '@/data/seed/exercises';
import { createProxyCallback } from '@/data/web/proxy';
import { createWorkerEngine } from '@/data/web/worker-engine';

let database: Database | null = null;

/**
 * The web twin of `client.ts`: same name, same contract, different engine.
 *
 * `expo-sqlite` on web needs cross-origin isolation headers that GitHub Pages
 * cannot send, and its synchronous bridge hangs in the browser. So the web
 * build runs SQLite in a worker (wa-sqlite on OPFS, see `web/sqlite.worker.ts`)
 * and drizzle reaches it through `sqlite-proxy`. Repositories only speak
 * drizzle, so they do not know which client they got.
 *
 * The handle is created synchronously; the worker opens the file in the
 * background and every query waits for it.
 */
export function getDatabase(): { db: Database } {
  if (!database) {
    const worker = new Worker(new URL('./web/sqlite.worker', window.location.href));
    // SAFETY: `Database` is the async half of drizzle's SQLite base class, which
    // the proxy database extends; only the driver-specific generics differ.
    database = drizzle(createProxyCallback(createWorkerEngine(worker)), {
      schema,
    }) as unknown as Database;
  }
  return { db: database };
}

export async function initializeDatabase(): Promise<{ exercises: number }> {
  const { db } = getDatabase();
  await migrate(db);
  await seedExercises(db);
  return { exercises: 0 };
}
