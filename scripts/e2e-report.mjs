#!/usr/bin/env node
/**
 * Builds a self-contained HTML report from a Maestro trace directory.
 *
 *   node scripts/e2e-report.mjs artifacts/e2e/trace artifacts/e2e/index.html
 *
 * Maestro's own `--format HTML` writes a 2 KB summary with a Bootstrap CDN link
 * and none of the steps. The useful data is in the trace: `commands.json` (one
 * entry per command, with status and duration) plus the PNGs. This turns both
 * into one file you can open offline, on a phone, with no network.
 */
import fs from 'node:fs';
import path from 'node:path';

const [traceDir, outFile = 'artifacts/e2e/index.html'] = process.argv.slice(2);

if (!traceDir) {
  console.error('usage: node scripts/e2e-report.mjs <trace-dir> [output.html]');
  process.exit(1);
}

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
if (!commandsPath) {
  console.error(`no commands.json under ${traceDir}`);
  process.exit(1);
}

const flowDir = path.dirname(commandsPath);
const commands = JSON.parse(fs.readFileSync(commandsPath, 'utf8'));

function selectorLabel(command) {
  const body = Object.values(command)[0] ?? {};
  const selector = body.selector ?? {};
  if (selector.idRegex) return selector.idRegex;
  if (selector.textRegex) return selector.textRegex;
  const condition = body.condition ?? {};
  const visible = condition.visible ?? condition.notVisible ?? {};
  if (visible.idRegex) return visible.idRegex;
  if (visible.textRegex) return visible.textRegex;
  if (body.text) return body.text;
  if (body.path) return body.path;
  return '';
}

function label(command) {
  const type = Object.keys(command)[0] ?? 'command';
  const names = {
    defineVariablesCommand: 'Variables',
    applyConfigurationCommand: 'Configuración',
    launchAppCommand: 'Abrir la app',
    tapOnElement: 'Tocar',
    assertConditionCommand: 'Verificar',
    takeScreenshotCommand: 'Captura',
    inputTextCommand: 'Escribir',
  };
  const verb = names[type] ?? type;
  const detail = selectorLabel(command);
  return detail ? `${verb} · ${detail}` : verb;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function seconds(ms) {
  if (typeof ms !== 'number' || Number.isNaN(ms)) return '—';
  return `${(ms / 1000).toFixed(2)} s`;
}

function inlineImage(relativePath) {
  const absolute = path.join(flowDir, relativePath);
  if (!fs.existsSync(absolute)) return null;
  return `data:image/png;base64,${fs.readFileSync(absolute).toString('base64')}`;
}

const rows = commands
  .filter((entry) => entry?.metadata)
  .map((entry) => {
    const meta = entry.metadata;
    const screenshot = (meta.artifacts ?? []).find(
      (artifact) => artifact.type === 'TAKE_SCREENSHOT',
    );
    const image = screenshot ? inlineImage(screenshot.path) : null;
    const status = meta.status ?? 'UNKNOWN';
    return {
      sequence: meta.sequenceNumber ?? 0,
      status,
      ok: status === 'COMPLETED',
      label: label(entry.command ?? {}),
      duration: seconds(meta.duration),
      image,
    };
  })
  .sort((a, b) => a.sequence - b.sequence);

const failed = rows.filter((row) => !row.ok);
const totalMs = rows.reduce((sum, row) => {
  const value = Number.parseFloat(row.duration);
  return sum + (Number.isNaN(value) ? 0 : value);
}, 0);
const verdict = failed.length === 0 ? 'VERDE' : 'ROJO';
const generatedAt = new Date().toISOString();

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Goat E2E — ${verdict}</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; padding: 24px; background: #0A0B0D; color: #F2F5F8;
         font: 15px/1.5 ui-sans-serif, system-ui, sans-serif; }
  h1 { font-size: 28px; margin: 0 0 4px; }
  .summary { color: #98A1AD; margin-bottom: 24px; }
  .pill { display: inline-block; padding: 2px 10px; border-radius: 999px;
          font-weight: 600; font-size: 13px; margin-right: 8px; }
  .ok { background: #16351f; color: #3DDC84; }
  .ko { background: #3a1616; color: #FF4D4D; }
  table { border-collapse: collapse; width: 100%; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #2A2E36; vertical-align: top; }
  th { color: #98A1AD; font-weight: 500; font-size: 13px; }
  td.step { white-space: nowrap; color: #6B7480; }
  td.dur { white-space: nowrap; color: #98A1AD; font-variant-numeric: tabular-nums; }
  img { max-width: 220px; border: 1px solid #2A2E36; border-radius: 8px; display: block; margin-top: 6px; }
  .koRow { background: #1a0f0f; }
</style>
</head>
<body>
  <h1>Goat · E2E</h1>
  <div class="summary">
    <span class="pill ${failed.length === 0 ? 'ok' : 'ko'}">${verdict}</span>
    ${rows.length} pasos · ${failed.length} con falla · ${seconds(totalMs)} sumados ·
    generado ${escapeHtml(generatedAt)}
  </div>
  <table>
    <thead>
      <tr><th>#</th><th>Paso</th><th>Estado</th><th>Duración</th></tr>
    </thead>
    <tbody>
${rows
  .map(
    (row) => `      <tr class="${row.ok ? '' : 'koRow'}">
        <td class="step">${row.sequence}</td>
        <td>${escapeHtml(row.label)}${row.image ? `<img src="${row.image}" alt="${escapeHtml(row.label)}">` : ''}</td>
        <td>${row.ok ? 'COMPLETED' : escapeHtml(row.status)}</td>
        <td class="dur">${row.duration}</td>
      </tr>`,
  )
  .join('\n')}
    </tbody>
  </table>
</body>
</html>
`;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, html);
console.log(
  `report: ${outFile} · ${rows.length} pasos · ${failed.length} fallas · ${(fs.statSync(outFile).size / 1024).toFixed(0)} KB`,
);
process.exit(failed.length === 0 ? 0 : 1);
