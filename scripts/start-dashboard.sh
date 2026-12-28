#!/usr/bin/env bash
set -euo pipefail

# 3. Check that nothing in either script can write to a database other than tms_erp_dashboard,
# including when DB_* variables are already set in the terminal. Stop with an error if they differ.
for var in DB_CONNECTION DB_HOST DB_PORT DB_DATABASE DB_USERNAME DB_PASSWORD; do
  val="${!var:-}"
  if [[ -n "$val" ]]; then
    if [[ "$var" == "DB_DATABASE" && "$val" != "tms_erp_dashboard" ]]; then
      echo "STOP: Terminal environment variable $var is set to '$val' (expected tms_erp_dashboard)." >&2
      exit 1
    elif [[ "$var" == "DB_CONNECTION" && "$val" != "mysql" ]]; then
      echo "STOP: Terminal environment variable $var is set to '$val' (expected mysql)." >&2
      exit 1
    fi
  fi
done

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="$ROOT/backend"
ENV_FILE="$BACKEND/.env.dashboard"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE. Run scripts/setup-dashboard-db.sh first." >&2
  exit 1
fi

# Kill any existing processes on ports 8000, 5173, 5174
fuser -k 8000/tcp 2>/dev/null || true
fuser -k 5173/tcp 2>/dev/null || true
fuser -k 5174/tcp 2>/dev/null || true
sleep 1

cd "$BACKEND"
php artisan config:clear --env=dashboard >/dev/null

# 1. Confirm from Laravel / ServeCommand whether web requests served by "php artisan serve --env=dashboard" really use .env.dashboard (proof without database write).
echo "== Verifying environment loading for web requests (read-only proof) =="
PROOF_OUTPUT=$(APP_ENV=dashboard php artisan tinker --env=dashboard --execute '
  echo "environment_file=" . app()->environmentFile() . "\n";
  echo "app_env=" . app()->environment() . "\n";
  echo "db_database=" . config("database.connections.mysql.database") . "\n";
' 2>/dev/null)
echo "$PROOF_OUTPUT"

if ! echo "$PROOF_OUTPUT" | grep -q "environment_file=.env.dashboard" || ! echo "$PROOF_OUTPUT" | grep -q "db_database=tms_erp_dashboard"; then
  echo "STOP: Environment verification failed. Web requests would not use .env.dashboard." >&2
  exit 1
fi

ACTUAL_DB=$(php artisan tinker --env=dashboard --execute='try { echo DB::selectOne("select database() as db")->db; } catch (Throwable $e) { echo "ERROR:".$e->getMessage(); }' 2>/dev/null | tail -n 1 | tr -d "\r")
echo "Laravel actual connected database: ${ACTUAL_DB}"
if [[ "$ACTUAL_DB" != "tms_erp_dashboard" ]]; then
  echo "STOP: connected database is not tms_erp_dashboard." >&2
  exit 1
fi

# Export APP_ENV=dashboard so ServeCommand and spawned php -S processes inherit it for web requests
export APP_ENV=dashboard

echo "Starting backend using backend/.env.dashboard (DB=tms_erp_dashboard) on http://127.0.0.1:8000"
php artisan serve --env=dashboard --host=127.0.0.1 --port=8000 &
BACKEND_PID=$!

cd "$ROOT/frontend"
echo "Starting frontend on http://127.0.0.1:5173"
npm run dev -- --host=127.0.0.1 --port=5173 &
FRONT_PID=$!

echo "PIDs: backend=$BACKEND_PID frontend=$FRONT_PID"
trap "kill $BACKEND_PID $FRONT_PID 2>/dev/null || true" EXIT
wait
