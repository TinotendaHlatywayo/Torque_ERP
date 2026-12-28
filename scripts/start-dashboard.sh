#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="$ROOT/backend"
ENV_FILE="$BACKEND/.env.dashboard"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE. Run scripts/setup-dashboard-db.sh first." >&2
  exit 1
fi

cd "$BACKEND"
php artisan config:clear --env=dashboard >/dev/null

ACTUAL_DB=$(php artisan tinker --env=dashboard --execute='try { echo DB::selectOne("select database() as db")->db; } catch (Throwable $e) { echo "ERROR:".$e->getMessage(); }' 2>/dev/null | tail -n 1 | tr -d "\r")
echo "Laravel actual connected database: ${ACTUAL_DB}"
if [[ "$ACTUAL_DB" != "tms_erp_dashboard" ]]; then
  echo "STOP: connected database is not tms_erp_dashboard." >&2
  exit 1
fi

echo "Starting backend using backend/.env.dashboard (DB=tms_erp_dashboard) on http://127.0.0.1:8000"
php artisan serve --env=dashboard --host=127.0.0.1 --port=8000 &
BACKEND_PID=$!

echo "Starting queue worker (sync driver configured; worker optional) and scheduler..."
php artisan queue:work --env=dashboard &
QUEUE_PID=$!
php artisan schedule:work --env=dashboard &
SCHED_PID=$!

cd "$ROOT/frontend"
echo "Starting frontend on http://127.0.0.1:5173"
npm run dev -- --host=127.0.0.1 --port=5173 &
FRONT_PID=$!

echo "PIDs: backend=$BACKEND_PID queue=$QUEUE_PID scheduler=$SCHED_PID frontend=$FRONT_PID"
wait
