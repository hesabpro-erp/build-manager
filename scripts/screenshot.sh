#!/usr/bin/env bash
# Capture docs screenshots with headless Chrome. Usage: ./scripts/screenshot.sh [base-url]
set -euo pipefail
BASE="${1:-http://localhost:3600}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/docs/screenshots"
PROFILE="$(mktemp -d)"
CHROME="${CHROME:-google-chrome}"
mkdir -p "$OUT"

warm() {
  "$CHROME" --headless=new --disable-gpu --no-sandbox --user-data-dir="$PROFILE" \
    --window-size=900,700 --virtual-time-budget=3000 --screenshot=/tmp/_warm.png \
    "$BASE/login/demo/$1" 2>/dev/null
}

shot() {
  "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
    --force-device-scale-factor=1 --virtual-time-budget=9000 \
    --user-data-dir="$PROFILE" --window-size="$2,$3" \
    --screenshot="$OUT/$1.png" "$4" 2>/dev/null
  echo "saved $OUT/$1.png"
}

shot 01-landing 1440 1180 "$BASE/"
shot 02-login 1440 980 "$BASE/login"
warm admin
shot 03-dashboard 1440 1000 "$BASE/app"
shot 04-projects 1440 1100 "$BASE/app/projects"
shot 05-project 1440 1200 "$BASE/app/project/1"
shot 06-tasks 1440 1050 "$BASE/app/tasks"
shot 07-diary 1440 1050 "$BASE/app/diary"
shot 08-materials 1440 1050 "$BASE/app/materials"
shot 09-expenses 1440 1050 "$BASE/app/expenses"
shot 10-payments 1440 1050 "$BASE/app/payments"
shot 11-progress 1440 1100 "$BASE/app/progress"
shot 12-documents 1440 1050 "$BASE/app/documents"
shot 13-reports 1440 1100 "$BASE/app/reports"
shot 14-admin 1440 1050 "$BASE/app/admin"
shot 15-mobile-worker 460 900 "$BASE/m/worker"
shot 16-mobile-engineer 460 900 "$BASE/m/engineer"
shot 20-w768 768 1100 "$BASE/"
shot 21-w1024 1024 1000 "$BASE/"
shot 22-w1920 1920 1000 "$BASE/"
rm -rf "$PROFILE"
