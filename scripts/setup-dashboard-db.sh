#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="$ROOT/backend"
ENV_FILE="$BACKEND/.env.dashboard"
ENV_EXAMPLE="$BACKEND/.env.example"

if [[ ! -f "$ENV_EXAMPLE" ]]; then
  echo "Missing $ENV_EXAMPLE" >&2
  exit 1
fi

# Create the dedicated dashboard env file if missing (git-ignored). Do not touch backend/.env.
if [[ ! -f "$ENV_FILE" ]]; then
  cat > "$ENV_FILE" <<'ENV'
APP_NAME="TMS ERP Dashboard"
APP_ENV=local
APP_KEY=
APP_DEBUG=true
APP_TIMEZONE=Africa/Harare
APP_URL=http://127.0.0.1:8000

APP_LOCALE=en
APP_FALLBACK_LOCALE=en
APP_FAKER_LOCALE=en_US

BCRYPT_ROUNDS=12

LOG_CHANNEL=stack
LOG_STACK=single
LOG_LEVEL=debug

# Separate local MySQL database for dashboard work (do NOT use torqueerp_test).
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=tms_erp_dashboard
DB_USERNAME=root
DB_PASSWORD=

# No Docker/services required.
SESSION_DRIVER=file
SESSION_LIFETIME=120
QUEUE_CONNECTION=sync
CACHE_STORE=file
FILESYSTEM_DISK=local
MAIL_MAILER=log
MAIL_FROM_ADDRESS="noreply@tms.local"
MAIL_FROM_NAME="${APP_NAME}"

BROADCAST_CONNECTION=log
VITE_APP_NAME="${APP_NAME}"
ENV
  echo "Created $ENV_FILE"
else
  echo "Using existing $ENV_FILE (not modified)"
fi

cd "$BACKEND"

# Before any DB write: clear cached config and verify target.
php artisan config:clear --env=dashboard >/dev/null
php artisan cache:clear --env=dashboard >/dev/null || true

echo "== MySQL server version (read-only) =="
mysql -h 127.0.0.1 -P 3306 -u root -N -e "SELECT VERSION();"

echo "== Target DB existence/table count (read-only) =="
DB_EXISTS=$(mysql -h 127.0.0.1 -P 3306 -u root -N -e "SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name='tms_erp_dashboard';")
TABLE_COUNT=0
if [[ "$DB_EXISTS" == "1" ]]; then
  TABLE_COUNT=$(mysql -h 127.0.0.1 -P 3306 -u root -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='tms_erp_dashboard';")
fi
echo "database_exists=${DB_EXISTS} table_count=${TABLE_COUNT}"

# Verify Laravel resolves the intended connection (no DB writes). If DB does not exist yet, connect to information_schema for the actual-database check.
echo "== Laravel config (env=dashboard, no writes) =="
php artisan config:clear --env=dashboard >/dev/null
php artisan tinker --env=dashboard --execute='$c=config("database.connections.".config("database.default")); echo "driver=".config("database.default")." host=".($c["host"]??"")." port=".($c["port"]??"")." database=".($c["database"]??"")." username=".($c["username"]??"")." env=".app()->environment()."\n";'

if [[ "$DB_EXISTS" == "1" ]]; then
  ACTUAL_DB=$(php artisan tinker --env=dashboard --execute='try { echo DB::selectOne("select database() as db")->db; } catch (Throwable $e) { echo "ERROR:".$e->getMessage(); }' 2>/dev/null | tail -n 1 | tr -d "\r")
  echo "Laravel actual connected database: ${ACTUAL_DB}"
  if [[ "$ACTUAL_DB" != "tms_erp_dashboard" ]]; then
    echo "STOP: connected database is not tms_erp_dashboard." >&2
    exit 1
  fi
  if [[ "$TABLE_COUNT" != "0" ]]; then
    echo "STOP: tms_erp_dashboard already contains tables. No changes made." >&2
    exit 1
  fi
else
  echo "Laravel actual connected database: (database does not exist yet; will be created only after confirmation)"
fi

echo
echo "About to RUN WRITES against MySQL host 127.0.0.1:3306 as root."
echo "Target database: tms_erp_dashboard (separate; will NOT touch torqueerp_test or .env)."
echo "Actions: create database if missing, key:generate (env file), migrate, db:seed, demo:seed."
read -r -p "Type YES to continue: " CONFIRM
if [[ "$CONFIRM" != "YES" ]]; then
  echo "Aborted. No writes performed."
  exit 1
fi

mysql -h 127.0.0.1 -P 3306 -u root -e "CREATE DATABASE IF NOT EXISTS tms_erp_dashboard CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
ACTUAL_DB=$(php artisan tinker --env=dashboard --execute='try { echo DB::selectOne("select database() as db")->db; } catch (Throwable $e) { echo "ERROR:".$e->getMessage(); }' 2>/dev/null | tail -n 1 | tr -d "\r")
echo "Laravel actual connected database (post-create): ${ACTUAL_DB}"
if [[ "$ACTUAL_DB" != "tms_erp_dashboard" ]]; then
  echo "STOP: connected database is not tms_erp_dashboard." >&2
  exit 1
fi

php artisan key:generate --env=dashboard --force
php artisan migrate --env=dashboard --force
php artisan db:seed --env=dashboard --force
php artisan demo:seed --env=dashboard

echo "Done. tms_erp_dashboard is ready."
