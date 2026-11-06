#!/usr/bin/env bash
# One unattended E2E run: emulator up, Metro up, flow, report, history, notify.
#
#   npm run e2e:daily
#
# Designed for a systemd timer that fires at 03:00 with Persistent=true, so a
# machine that was off simply runs it at the next boot instead. Everything it
# starts, it stops, unless it was already running when the run began.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ADB="${ADB:-$HOME/Android/Sdk/platform-tools/adb}"
EMULATOR="${EMULATOR:-$HOME/Android/Sdk/emulator/emulator}"
AVD="${AVD:-Pixel_7}"
export PATH="$HOME/.maestro/bin:$PATH"
export JAVA_HOME="${JAVA_HOME:-/opt/android-studio/jbr}"

STAMP="$(date +%Y%m%d-%H%M)"
OUT="$ROOT/artifacts/e2e/runs/$STAMP"
LOG="$ROOT/artifacts/e2e/daily.log"
LOG_DIR="$(dirname "$LOG")"
mkdir -p "$OUT" "$LOG_DIR"

STARTED_EMULATOR=0
STARTED_METRO=0
RESULT="fail"

log() {
  local line
  line="[$(date +%H:%M:%S)] $*"
  echo "$line" | tee -a "$LOG"
}

# The system binary, never a wrapper from ~/.local/bin: this machine has one that
# rewrites anything containing "·" as if it came from a coding agent, so the
# notification never reaches the desktop as written.
NOTIFY_BIN="${NOTIFY_BIN:-/usr/bin/notify-send}"

notify() {
  local title="$1"
  local body="$2"
  local urgency="$3"
  if [ -x "$NOTIFY_BIN" ]; then
    if "$NOTIFY_BIN" --urgency="$urgency" --app-name="Goat E2E" "$title" "$body" 2>>"$LOG"; then
      log "notificación enviada: $title"
    else
      log "ERROR: no se pudo notificar ($NOTIFY_BIN)"
    fi
  else
    log "ERROR: $NOTIFY_BIN no existe; no hay notificación"
  fi
}

cleanup() {
  if [ "$STARTED_METRO" = "1" ]; then
    log "deteniendo Metro"
    pkill -f "expo start --port 8081" >/dev/null 2>&1 || true
  fi
  if [ "$STARTED_EMULATOR" = "1" ]; then
    log "deteniendo el emulador"
    "$ADB" emu kill >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

log "arranca la corrida diaria · salida $OUT"

# --- emulator ---------------------------------------------------------------
if [ "$("$ADB" get-state 2>/dev/null || true)" != "device" ]; then
  log "arrancando el emulador $AVD sin ventana"
  STARTED_EMULATOR=1
  nohup "$EMULATOR" -avd "$AVD" -no-window -no-audio -no-boot-anim -no-snapshot-load \
    > "$LOG_DIR/emulator.log" 2>&1 &
  if ! timeout 180 "$ADB" wait-for-device; then
    log "ERROR: el emulador no apareció en 3 minutos"
    notify "Goat E2E: no arrancó" "El emulador no apareció. Ver $LOG" critical
    exit 1
  fi
  for _ in $(seq 1 90); do
    [ "$("$ADB" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break
    sleep 2
  done
  log "emulador listo"
else
  log "emulador ya estaba corriendo"
fi

# --- Metro ------------------------------------------------------------------
if ! curl -sf -m 3 http://localhost:8081/status >/dev/null 2>&1; then
  log "arrancando Metro"
  STARTED_METRO=1
  CI=1 nohup npx expo start --port 8081 > "$LOG_DIR/metro.log" 2>&1 &
  for _ in $(seq 1 60); do
    curl -sf -m 2 http://localhost:8081/status >/dev/null 2>&1 && break
    sleep 2
  done
fi

if ! curl -sf -m 3 http://localhost:8081/status >/dev/null 2>&1; then
  log "ERROR: Metro no responde en 8081"
  notify "Goat E2E: no arrancó" "Metro no responde. Ver $LOG" critical
  exit 1
fi

"$ADB" reverse tcp:8081 tcp:8081 >/dev/null 2>&1 || true

# --- flow -------------------------------------------------------------------
log "corriendo el flujo"
maestro test .maestro/core-loop.yaml --test-output-dir "$OUT/trace" >> "$LOG" 2>&1
MAESTRO_STATUS=$?
[ "$MAESTRO_STATUS" -eq 0 ] && RESULT="pass"
log "maestro terminó con estado $MAESTRO_STATUS"

# --- report + history -------------------------------------------------------
node scripts/e2e-report.mjs "$OUT/trace" "$OUT/index.html" >> "$LOG" 2>&1 || true
node scripts/e2e-history.mjs "$OUT/trace" "runs/$STAMP/index.html" --result "$RESULT" >> "$LOG" 2>&1 || true

# --- notify -----------------------------------------------------------------
if [ "$RESULT" = "pass" ]; then
  notify "Goat E2E: verde" "El loop completo pasó. Reporte: artifacts/e2e/index.html" normal
else
  notify "Goat E2E: rojo" "Falló el flujo. Ver artifacts/e2e/runs/$STAMP/index.html" critical
fi

log "fin · $RESULT"
[ "$RESULT" = "pass" ] || exit 1
