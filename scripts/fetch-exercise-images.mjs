/**
 * Downloads the free-exercise-db studio photos referenced by
 * src/features/exercises/exercise-images-data.ts into assets/exercises/,
 * so they can be bundled with require() and used offline.
 *
 * Idempotent: files that already exist (non-empty) are not downloaded again.
 * Not run in CI or `npm run verify`; run by hand when the image map changes.
 *
 * Usage: node scripts/fetch-exercise-images.mjs
 */
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DATA_FILE = path.resolve('src/features/exercises/exercise-images-data.ts');
const OUTPUT_DIR = path.resolve('assets/exercises');
const BASE_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';
const PHASES = ['0.jpg', '1.jpg'];

function extractDbIds(source) {
  // Captures the quoted free-exercise-db ids after `:` in EXERCISE_ID_MAP.
  // Map keys are excluded: they are unquoted or contain spaces/accents, and
  // the base URL constant does not match because of the `:` inside the URL.
  const ids = new Set();
  const pattern = /:\s*'([A-Za-z0-9][A-Za-z0-9_-]*)'/g;
  for (const match of source.matchAll(pattern)) {
    ids.add(match[1]);
  }
  return [...ids].sort();
}

async function download(targetPath, url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  const body = Buffer.from(await response.arrayBuffer());
  if (body.length === 0) {
    throw new Error(`empty body for ${url}`);
  }
  await writeFile(targetPath, body);
}

async function main() {
  const source = await import('node:fs/promises').then((fs) => fs.readFile(DATA_FILE, 'utf8'));
  const dbIds = extractDbIds(source);
  if (dbIds.length === 0) {
    console.error(`No exercise ids found in ${DATA_FILE}`);
    process.exitCode = 1;
    return;
  }

  let downloaded = 0;
  let skipped = 0;
  const failures = [];

  for (const dbId of dbIds) {
    for (const phase of PHASES) {
      const targetPath = path.join(OUTPUT_DIR, dbId, phase);
      const url = `${BASE_URL}/${dbId}/${phase}`;
      try {
        const existing = await stat(targetPath).catch(() => null);
        if (existing && existing.size > 0) {
          skipped += 1;
          continue;
        }
        await mkdir(path.dirname(targetPath), { recursive: true });
        await download(targetPath, url);
        downloaded += 1;
      } catch (error) {
        failures.push(`${url}: ${error.message}`);
      }
    }
  }

  console.log(
    `exercise images: ${downloaded} downloaded, ${skipped} already present, ` +
      `${dbIds.length} exercises x ${PHASES.length} phases checked`,
  );
  if (failures.length > 0) {
    console.error('Failed downloads:');
    for (const failure of failures) {
      console.error(`  ${failure}`);
    }
    process.exitCode = 1;
  }
}

await main();
