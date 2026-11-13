/**
 * Post-export step of `npm run build:web`. Walks dist/, replaces the build
 * placeholders in dist/sw.js with the full build file list and a content
 * build id, so the service worker precaches the whole build on install and
 * a new deploy replaces the previous cache instead of coexisting with it.
 *
 * The source of truth stays in public/sw.js; only the dist/ copy is patched.
 * Idempotent: running it twice over the same dist/ produces the same result.
 *
 * Usage: node scripts/apply-sw-manifest.mjs
 */
import { createHash } from 'node:crypto';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DIST_DIR = path.resolve('dist');
const SW_PATH = path.join(DIST_DIR, 'sw.js');
const ID_TOKEN = '@goat-build-id@';
const FILES_TOKEN = '/* @goat-build-files */ []';
const EXCLUDED_FILES = new Set(['sw.js']);

async function walk(dir, base = '') {
  const entries = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const relativePath = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      entries.push(...(await walk(path.join(dir, entry.name), relativePath)));
    } else if (!EXCLUDED_FILES.has(relativePath)) {
      entries.push(relativePath);
    }
  }
  return entries.sort();
}

async function main() {
  let files;
  try {
    files = await walk(DIST_DIR);
  } catch {
    console.error(
      'dist/ not found. Run `npm run build:web` (expo export) before patching the service worker.',
    );
    process.exitCode = 1;
    return;
  }

  const sizes = await Promise.all(
    files.map(async (relativePath) => {
      const info = await stat(path.join(DIST_DIR, relativePath));
      return `${relativePath}:${info.size}`;
    }),
  );
  const buildId = createHash('sha1').update(sizes.join('\n')).digest('hex').slice(0, 12);

  const sw = await readFile(SW_PATH, 'utf8');
  if (!sw.includes(ID_TOKEN) || !sw.includes(FILES_TOKEN)) {
    console.error(
      `dist/sw.js does not contain the ${ID_TOKEN} / ${FILES_TOKEN} placeholders; ` +
        'public/sw.js and dist/ are out of sync.',
    );
    process.exitCode = 1;
    return;
  }

  const patched = sw
    .replaceAll(ID_TOKEN, buildId)
    .replace(FILES_TOKEN, `/* build ${buildId}, ${files.length} files */ ${JSON.stringify(files)}`);

  await writeFile(SW_PATH, patched);
  console.log(
    `service worker manifest: build ${buildId}, ${files.length} files precached ` +
      '(index.html + chunks, fonts, photos and wasm).',
  );
}

await main();
