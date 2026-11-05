#!/usr/bin/env bash
# Run the Maestro E2E flow against the Android emulator.
#
#   npm run e2e
#
# Every prerequisite is checked up front with the fix in the message, because a
# half-installed Maestro driver or a missing `adb reverse` fails deep inside the
# flow with an error that says nothing about the cause.
set -euo pipefail

ADB="${ADB:-$HOME/Android/Sdk/platform-tools/adb}"
MAESTRO_HOME="${MAESTRO_HOME:-$HOME/.maestro/bin}"
MIN_FREE_KB=$((400 * 1024))

if ! command -v maestro >/dev/null 2>&1 && [ ! -x "$MAESTRO_HOME/maestro" ]; then
  echo "maestro not found. Install it with:" >&2
  echo "  curl -fsSL https://get.maestro.mobile.dev | bash" >&2
  exit 1
fi
export PATH="$MAESTRO_HOME:$PATH"

if ! command -v java >/dev/null 2>&1; then
  echo "java not found. Maestro needs Java 17 or 21; point JAVA_HOME at one." >&2
  exit 1
fi

if [ ! -x "$ADB" ] && ! command -v adb >/dev/null 2>&1; then
  echo "adb not found. Install android-platform-tools." >&2
  exit 1
fi
ADB="$(command -v adb || echo "$ADB")"

if [ "$("$ADB" get-state 2>/dev/null || true)" != "device" ]; then
  echo "No device or emulator attached. Start one, then check: $ADB devices" >&2
  exit 1
fi

free_kb="$("$ADB" shell df -k /data 2>/dev/null | awk 'NR==2 {print $4}')"
if [ -n "${free_kb:-}" ] && [ "$free_kb" -lt "$MIN_FREE_KB" ]; then
  echo "Emulator has $((free_kb / 1024)) MB free; Maestro needs about 400 MB to install its driver." >&2
  echo "Free space with:" >&2
  echo "  $ADB shell pm trim-caches 4096M" >&2
  echo "  $ADB shell cmd package compile --reset -a" >&2
  exit 1
fi

echo "Forwarding Metro port 8081 into the device..."
"$ADB" reverse tcp:8081 tcp:8081 >/dev/null

echo "Running Maestro..."
exec maestro test .maestro/core-loop.yaml "$@"
