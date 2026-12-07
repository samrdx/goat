/**
 * @jest-environment node
 *
 * CLI behaviour of `scripts/check-dist-subpath.mjs`, run against throwaway
 * fixture trees in the OS temp directory: it must produce the Pages fallback
 * (`dist/404.html`, a byte-for-byte copy of the shell) and fail loudly on the
 * paths that used to fail silently.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CLI = path.resolve(__dirname, '../../scripts/check-dist-subpath.mjs');
const SHELL = '<script src="/goat/_expo/static/js/web/entry.js"></script>';

interface Run {
  status: number | null;
  stderr: string;
  stdout: string;
}

function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'goat-subpath-'));
  for (const [name, content] of Object.entries(files)) {
    const full = path.join(root, 'dist', name);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return root;
}

function run(cwd: string, env: Record<string, string> = {}): Run {
  const result = spawnSync(process.execPath, [CLI], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GOAT_BASE_URL: '/goat', ...env },
  });
  return { status: result.status, stderr: result.stderr, stdout: result.stdout };
}

describe('check-dist-subpath CLI', () => {
  it('produces dist/404.html as a byte-for-byte copy of index.html', () => {
    const cwd = fixture({ 'index.html': SHELL });
    const result = run(cwd);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(existsSync(path.join(cwd, 'dist/404.html'))).toBe(true);
    expect(readFileSync(path.join(cwd, 'dist/404.html'), 'utf8')).toBe(
      readFileSync(path.join(cwd, 'dist/index.html'), 'utf8'),
    );
  });

  it('fails on an empty GOAT_BASE_URL instead of checking a root build', () => {
    const cwd = fixture({ 'index.html': SHELL });
    const result = run(cwd, { GOAT_BASE_URL: '' });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('GOAT_BASE_URL');
  });

  it('fails when dist/ is missing', () => {
    const cwd = mkdtempSync(path.join(os.tmpdir(), 'goat-subpath-'));
    const result = run(cwd);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('dist/ not found');
  });

  it('fails when a build URL is left outside the base', () => {
    const cwd = fixture({
      'index.html': SHELL,
      '_expo/static/js/web/entry.js': 'import("/_expo/static/js/web/late.js");',
    });
    const result = run(cwd);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('/_expo/static/js/web/late.js');
  });
});
