/**
 * Pure helpers behind `scripts/check-dist-subpath.mjs`, the post-export guard
 * of `npm run build:web`. CommonJS on purpose: Jest (jest-expo) loads it
 * directly, and the .mjs CLI imports it through Node's CJS interop.
 *
 * Background: the PWA is served from a hosting subpath (`/goat/` on GitHub
 * Pages). Expo's `experiments.baseUrl` (set through `GOAT_BASE_URL` in
 * `app.config.js`) prefixes every URL the export emits. This guard proves it
 * did: any root-absolute build URL left without the prefix would 404 in
 * production, so the build must fail instead.
 */

/**
 * Normalises a base URL to "/segment[/segment]" with no trailing slash.
 * Returns "" for the domain root (undefined, "", "/").
 */
function normalizeBaseUrl(raw) {
  const trimmed = String(raw ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '');
  return trimmed === '' ? '' : `/${trimmed}`;
}

// expo-router's data-loader endpoint exists in the bundle but is only
// requested by server-rendered output; this app exports `output: "single"`.
const SERVER_ONLY = /^\/_expo\/loaders(?:[/$]|$)/;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Returns the root-absolute build URLs in `content` that do not start with
 * `baseUrl`:
 *  - quoted "/_expo/..." and "/assets/..." strings (chunk loaders, asset
 *    registrations);
 *  - src/href attributes starting with "/" in HTML (scripts, icons, manifest).
 * Protocol-relative URLs ("//cdn...") are ignored. Nothing is reported for
 * the domain root, where absolute URLs are correct.
 *
 * @param {string} content
 * @param {string} baseUrl
 * @returns {string[]} the distinct offending URLs
 */
function findUnprefixedAbsoluteUrls(content, baseUrl) {
  const base = normalizeBaseUrl(baseUrl);
  if (base === '') {
    return [];
  }

  const found = new Set();
  const buildDirs = /["'`(](\/(?:_expo|assets)\/[^"'`\s)]*)/g;
  for (const match of content.matchAll(buildDirs)) {
    if (!SERVER_ONLY.test(match[1])) {
      found.add(match[1]);
    }
  }

  const underBase = new RegExp(`^${escapeRegExp(base)}(?:/|$)`);
  const htmlAttr = /\b(?:src|href)=["'](\/(?!\/)[^"']*)["']/g;
  for (const match of content.matchAll(htmlAttr)) {
    if (!underBase.test(match[1])) {
      found.add(match[1]);
    }
  }

  return [...found];
}

/**
 * Checks a set of built files.
 *
 * @param {{ path: string, content: string }[]} files
 * @param {string} baseUrl
 * @returns {{ file: string, url: string }[]}
 */
function findSubpathViolations(files, baseUrl) {
  return files.flatMap(({ path, content }) =>
    findUnprefixedAbsoluteUrls(content, baseUrl).map((url) => ({ file: path, url })),
  );
}

/**
 * Rewrites the root-absolute `src`/`href` attributes of an HTML document to
 * live under `baseUrl` (`/goat/favicon.png`), so the shell's static links work
 * on a deep link too: a relative URL would resolve against the current route.
 * Protocol-relative URLs ("//cdn...") are left alone, and the domain root
 * changes nothing.
 *
 * @param {string} html
 * @param {string} baseUrl
 * @returns {string}
 */
function applyHtmlBaseUrl(html, baseUrl) {
  const base = normalizeBaseUrl(baseUrl);
  if (base === '') {
    return html;
  }
  return html.replace(/\b(src|href)="(\/(?!\/)[^"]*)"/g, (match, attr, url) => {
    if (url === base || url.startsWith(`${base}/`)) {
      return match;
    }
    return `${attr}="${base}${url}"`;
  });
}

/**
 * GitHub Pages answers unknown paths with `404.html`, so deep links
 * (`/goat/history`) reach the SPA only when that fallback is the very same
 * document as `index.html`.
 *
 * @param {{ index: string, fallback: string | null }} files
 * @returns {'ok' | 'missing' | 'differs'}
 */
function checkFallback({ index, fallback }) {
  if (fallback === null) {
    return 'missing';
  }
  return fallback === index ? 'ok' : 'differs';
}

module.exports = {
  normalizeBaseUrl,
  checkFallback,
  findUnprefixedAbsoluteUrls,
  findSubpathViolations,
  applyHtmlBaseUrl,
};
