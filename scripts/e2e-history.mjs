#!/usr/bin/env node
/**
 * Appends one E2E run to a local history and renders an index page.
 *
 *   node scripts/e2e-history.mjs <trace-dir> <report-href> [--result pass|fail]
 *
 * The history is the thing Allure would have given us, without a service: a
 * rolling list of runs, how many steps each one got through, and a strip that
 * makes a red day obvious at a glance.
 */
import fs from 'node:fs';
import path from 'node:path';

const [traceDir, reportHref = '', ...flags] = process.argv.slice(2);
const resultFlag = flags.includes('--result') ? flags[flags.indexOf('--result') + 1] : null;

if (!traceDir) {
  console.error(
    'usage: node scripts/e2e-history.mjs <trace-dir> <report-href> [--result pass|fail]',
  );
  process.exit(1);
}

const HISTORY_DIR = path.join('artifacts', 'e2e');
const HISTORY_FILE = path.join(HISTORY_DIR, 'history.json');
const MAX_RUNS = 90;

function findCommandsJson(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const next = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findCommandsJson(next);
      if (found) return found;
    } else if (entry.name === 'commands.json') {
      return next;
    }
  }
  return null;
}

const commandsPath = findCommandsJson(traceDir);
const commands = commandsPath ? JSON.parse(fs.readFileSync(commandsPath, 'utf8')) : [];
const executed = commands.filter((entry) => entry?.metadata);
const failures = executed.filter((entry) => entry.metadata.status !== 'COMPLETED').length;
const durationMs = executed.reduce((sum, entry) => sum + (entry.metadata.duration ?? 0), 0);
const result = resultFlag ?? (failures === 0 ? 'pass' : 'fail');

const history = fs.existsSync(HISTORY_FILE)
  ? JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'))
  : { runs: [] };

history.runs.unshift({
  at: new Date().toISOString(),
  result,
  steps: executed.length,
  failures,
  durationMs,
  report: reportHref,
});
history.runs = history.runs.slice(0, MAX_RUNS);

fs.mkdirSync(HISTORY_DIR, { recursive: true });
fs.writeFileSync(HISTORY_FILE, `${JSON.stringify(history, null, 2)}\n`);
fs.writeFileSync(path.join(HISTORY_DIR, 'index.html'), render(history.runs));

const greens = history.runs.filter((run) => run.result === 'pass').length;
console.log(
  `history: ${history.runs.length} corridas · ${greens} verdes · última ${result} (${executed.length} pasos, ${failures} fallas)`,
);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function seconds(ms) {
  if (typeof ms !== 'number' || Number.isNaN(ms) || ms === 0) return '—';
  return `${(ms / 1000).toFixed(1)} s`;
}

function render(runs) {
  const strip = runs
    .slice(0, 30)
    .reverse()
    .map(
      (run) =>
        `<span class="tick ${run.result}" title="${escapeHtml(run.at)} · ${run.result} · ${run.failures} fallas"></span>`,
    )
    .join('');

  const rows = runs
    .map((run) => {
      const when = new Date(run.at);
      const label = when.toISOString().slice(0, 16).replace('T', ' ');
      const report = run.report
        ? `<a href="${escapeHtml(run.report)}">ver</a>`
        : '<span class="muted">—</span>';
      return `      <tr class="${run.result === 'pass' ? '' : 'koRow'}">
        <td>${escapeHtml(label)}</td>
        <td><span class="pill ${run.result === 'pass' ? 'ok' : 'ko'}">${run.result === 'pass' ? 'VERDE' : 'ROJO'}</span></td>
        <td class="num">${run.steps}</td>
        <td class="num">${run.failures}</td>
        <td class="num">${seconds(run.durationMs)}</td>
        <td>${report}</td>
      </tr>`;
    })
    .join('\n');

  const last = runs[0];
  const greens = runs.filter((run) => run.result === 'pass').length;

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Goat · historial E2E</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; padding: 24px; background: #0A0B0D; color: #F2F5F8;
         font: 15px/1.5 ui-sans-serif, system-ui, sans-serif; }
  h1 { font-size: 28px; margin: 0 0 4px; }
  .summary { color: #98A1AD; margin-bottom: 20px; }
  .strip { display: flex; gap: 3px; margin: 16px 0 24px; }
  .tick { width: 14px; height: 22px; border-radius: 3px; display: inline-block; }
  .tick.pass { background: #3DDC84; }
  .tick.fail { background: #FF4D4D; }
  table { border-collapse: collapse; width: 100%; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #2A2E36; }
  th { color: #98A1AD; font-weight: 500; font-size: 13px; }
  .num { font-variant-numeric: tabular-nums; color: #98A1AD; }
  .koRow { background: #1a0f0f; }
  .pill { padding: 2px 10px; border-radius: 999px; font-weight: 600; font-size: 13px; }
  .ok { background: #16351f; color: #3DDC84; }
  .ko { background: #3a1616; color: #FF4D4D; }
  a { color: #C6FF00; }
  .muted { color: #6B7480; }
</style>
</head>
<body>
  <h1>Goat · historial E2E</h1>
  <div class="summary">
    ${runs.length} corridas · ${greens} verdes · última ${last ? escapeHtml(last.at) : '—'} ·
    ${last ? `${last.steps} pasos, ${last.failures} fallas` : 'sin datos'}
  </div>
  <div class="strip">${strip}</div>
  <table>
    <thead>
      <tr><th>Corrida</th><th>Resultado</th><th>Pasos</th><th>Fallas</th><th>Duración</th><th>Reporte</th></tr>
    </thead>
    <tbody>
${rows}
    </tbody>
  </table>
</body>
</html>
`;
}
