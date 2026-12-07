/**
 * Post-export step of `npm run build:web`. Prefixes the root-absolute links of
 * dist/index.html with GOAT_BASE_URL (the hosting subpath, `/goat` on GitHub
 * Pages), then fails the build when dist/ still contains a root-absolute build
 * URL that is not under that base. The JS/asset prefixing itself is done by
 * Expo (`experiments.baseUrl`, wired in app.config.js); this proves it.
 *
 * Usage: GOAT_BASE_URL=/goat node scripts/check-dist-subpath.mjs
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const { applyHtmlBaseUrl, findSubpathViolations, normalizeBaseUrl } = createRequire(
  import.meta.url,
)('./lib/subpath.js');

const DIST_DIR = path.resolve('dist');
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

  const files = await Promise.all(
    paths.map(async (file) => {
      const relativePath = path.relative(DIST_DIR, file);
      const content = await readFile(file, 'utf8');
      if (relativePath !== 'index.html') {
        return { path: relativePath, content };
      }
      const patched = applyHtmlBaseUrl(content, baseUrl);
      if (patched !== content) {
        await writeFile(file, patched);
      }
      return { path: relativePath, content: patched };
    }),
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
  console.log(`subpath check: ${files.length} files, every build URL is under ${baseUrl}/.`);
}

await main();
