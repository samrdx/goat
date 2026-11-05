#!/usr/bin/env bash
# Installs the user-level systemd timer that runs the E2E once a day.
#
#   bash scripts/install-e2e-timer.sh
#
# OnCalendar=03:00 with Persistent=true means: if the machine was off at 03:00,
# systemd runs the job as soon as it boots. That is the whole point — the run
# does not depend on leaving the computer on overnight.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
UNIT_DIR="$HOME/.config/systemd/user"
mkdir -p "$UNIT_DIR"

cat > "$UNIT_DIR/goat-e2e.service" <<EOF
[Unit]
Description=Goat E2E — core loop on the Android emulator
After=graphical-session.target

[Service]
Type=oneshot
WorkingDirectory=$ROOT
ExecStart=/usr/bin/bash $ROOT/scripts/e2e-daily.sh
TimeoutStartSec=3600
# The emulator and Gradle both want more than the default.
Nice=10
EOF

cat > "$UNIT_DIR/goat-e2e.timer" <<'EOF'
[Unit]
Description=Goat E2E una vez por día (03:00, o al encender si se la perdió)

[Timer]
OnCalendar=*-*-* 03:00:00
Persistent=true
RandomizedDelaySec=10m
Unit=goat-e2e.service

[Install]
WantedBy=timers.target
EOF

systemctl --user daemon-reload
systemctl --user enable --now goat-e2e.timer

echo "Timer instalado. Estado:"
systemctl --user list-timers goat-e2e.timer --no-pager || true
echo
echo "Comandos útiles:"
echo "  systemctl --user start goat-e2e.service     # correr ahora"
echo "  journalctl --user -u goat-e2e.service -f    # seguir el log"
echo "  systemctl --user disable --now goat-e2e.timer  # apagarlo"
