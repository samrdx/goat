/**
 * Post-export step of `npm run build:web`. Prefixes the root-absolute links of
 * dist/index.html with GOAT_BASE_URL (the hosting subpath, `/goat` on GitHub
 * Pages), writes dist/404.html as the Pages fallback (a byte-for-byte copy of
 * the shell, so deep links never reach the host's 404 page), then fails the
 * build when dist/ still contains a root-absolute build URL that is not under
 * that base. The JS/asset prefixing itself is done by Expo
 * (`experiments.baseUrl`, wired in app.config.js); this proves it.
 *
 * Runs last, after `apply-sw-manifest.mjs`, so the patched service worker with
 * its full BUILD_FILES list is part of the checked tree.
 *
 * Usage: GOAT_BASE_URL=/goat node scripts/check-dist-subpath.mjs
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const { applyHtmlBaseUrl, checkFallback, findSubpathViolations, normalizeBaseUrl } = createRequire(
  import.meta.url,
)('./lib/subpath.js');

const DIST_DIR = path.resolve('dist');
const INDEX_PATH = path.join(DIST_DIR, 'index.html');
const FALLBACK_PATH = path.join(DIST_DIR, '404.html');
const TEXT_FILE = /\.(?:html|js|json|css|webmanifest)$/;

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full)));
    } else if (TEXT_FILE.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

async function readOrNull(file) {
  try {
    return await readFile(file, 'utf8');
  } catch {
    return null;
  }
}

async function main() {
  const baseUrl = normalizeBaseUrl(process.env.GOAT_BASE_URL);
  if (baseUrl === '') {
    console.error('GOAT_BASE_URL is empty: refusing to check a build meant for a subpath.');
    process.exitCode = 1;
    return;
  }

  let paths;
  try {
    paths = await walk(DIST_DIR);
  } catch {
    console.error('dist/ not found. Run `expo export --platform web` first.');
    process.exitCode = 1;
    return;
  }

  const exported = await readFile(INDEX_PATH, 'utf8');
  const index = applyHtmlBaseUrl(exported, baseUrl);
  if (index !== exported) {
    await writeFile(INDEX_PATH, index);
  }

  // Produce the fallback, then assert what actually landed on disk.
  await writeFile(FALLBACK_PATH, index);
  const fallback = checkFallback({ index, fallback: await readOrNull(FALLBACK_PATH) });
  if (fallback !== 'ok') {
    console.error(`dist/404.html is ${fallback}: it must be a byte-for-byte copy of index.html.`);
    process.exitCode = 1;
    return;
  }

  const files = await Promise.all(
    paths.map(async (file) => ({
      path: path.relative(DIST_DIR, file),
      content: file === INDEX_PATH ? index : await readFile(file, 'utf8'),
    })),
  );
  const violations = findSubpathViolations(files, baseUrl);

  if (violations.length > 0) {
    console.error(`subpath check failed: ${violations.length} URL(s) not under ${baseUrl}/:`);
    for (const { file, url } of violations.slice(0, 20)) {
      console.error(`  ${file}: ${url}`);
    }
    process.exitCode = 1;
    return;
  }
  console.log(
    `subpath check: ${files.length} files, 404.html mirrors the shell, every build URL is under ${baseUrl}/.`,
  );
}

await main();
