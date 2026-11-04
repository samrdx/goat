#!/usr/bin/env bash
# Capture the current screen at three Android widths for docs/design-review.md.
#
#   npm run design:capture -- hoy
#
# Writes artifacts/design-review/<timestamp>/<label>-<width>.png and always
# resets the display override, including on failure.
set -euo pipefail

LABEL="${1:-screen}"
SIZES=("360x800" "411x891" "480x1040")
OUT_ROOT="artifacts/design-review"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT_DIR="$OUT_ROOT/$STAMP"

if ! command -v adb >/dev/null 2>&1; then
  echo "adb not found. Install android-platform-tools (PLAN.md section 9)." >&2
  exit 1
fi

if [ "$(adb get-state 2>/dev/null || true)" != "device" ]; then
  echo "No device or emulator attached. Start one, then run: adb devices" >&2
  exit 1
fi

cleanup() {
  adb shell wm size reset >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

mkdir -p "$OUT_DIR"
echo "Capturing '$LABEL' at ${#SIZES[@]} widths into $OUT_DIR"

for size in "${SIZES[@]}"; do
  width="${size%x*}"
  adb shell wm size "$size" >/dev/null
  # The layout reflows on the next frame; give the app one beat to settle.
  sleep 1.2
  adb exec-out screencap -p > "$OUT_DIR/$LABEL-$width.png"
  echo "  $width dp -> $LABEL-$width.png"
done

echo "Done. Read them together, then judge against docs/design-review.md."
