#!/usr/bin/env bash
# Download the latest E2E HTML report from GitHub Actions and open it.
#
#   npm run e2e:report            # last run that produced an artifact
#   npm run e2e:report -- 41957780295   # a specific run
#
# The report is not on a URL because GitHub Pages on a private repo needs a paid
# plan, and a Pages site is publicly reachable while the report embeds screenshots
# of real workouts. It lives as a workflow artifact instead.
set -euo pipefail

RUN_ID="${1:-}"
DEST="${2:-/tmp/opencode/e2e-report}"

if [ -z "$RUN_ID" ]; then
  RUN_ID="$(gh run list --workflow=nightly-e2e.yaml --limit 20 \
    --json databaseId,conclusion \
    -q '[.[] | select(.conclusion != "cancelled")][0].databaseId')"
fi

if [ -z "$RUN_ID" ] || [ "$RUN_ID" = "null" ]; then
  echo "No run with an artifact yet. Run the workflow first, or pass a run id." >&2
  exit 1
fi

rm -rf "$DEST"
gh run download "$RUN_ID" -n maestro-report -D "$DEST"

HTML="$(find "$DEST" -name index.html | head -1)"
if [ -z "$HTML" ]; then
  echo "The artifact downloaded but contains no index.html. Contents:" >&2
  find "$DEST" -maxdepth 2 -type f | head -10 >&2
  exit 1
fi

echo "Report: $HTML"
xdg-open "$HTML" >/dev/null 2>&1 || open "$HTML" >/dev/null 2>&1 || echo "Open it manually."
