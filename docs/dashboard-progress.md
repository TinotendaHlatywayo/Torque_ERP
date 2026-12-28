# Dashboard rebuild progress

## Status (as of 2026-12-28)

- Branch: `dashboard-rebuild`
- Commits: `39cc0ea` (globe/platform/demo fixes), `68fa4b4` (Phase 1 cash ledger), `c69abee` (Phase 2 cost fields), `d5902b4` (Phase 3 monthly sales target), `12a3b83` (is_demo payment-account guard — committed; no .env/docs/design committed).
- `docs/design/tms-dashboard-final.html` is the design reference (untracked, will be deleted by user after the dashboard is verified).
- Local development uses XAMPP and host processes (`tms_start.sh`, `start-dev.sh`), not Docker Compose. The compose `db` service is not running in this environment.
- No migrations were applied to any live database. The Phase 2 migration (`backend/database/migrations/2026_12_28_000001_add_unit_cost_minor_to_products_and_sale_items.php`) and the is_demo migration (`backend/database/migrations/2026_12_28_000002_add_is_demo_to_payment_accounts.php`) exist but have not been run against a live DB (tests use `RefreshDatabase` / SQLite in-memory).

## Open checks (must remain true)

### 1) Real payments must never post to a demo account — FIXED (flag-based, tests pass)

- `backend/database/migrations/2026_12_28_000002_add_is_demo_to_payment_accounts.php` adds `is_demo` (boolean, default false, additive) to `payment_accounts`. **Not applied to any live DB.**
- `backend/app/Models/PaymentAccount.php` casts/fills `is_demo`.
- `backend/app/Support/PaymentAccountResolver.php` now rejects by `is_demo` flag (not by name). Real checkout (`allowDemoAccounts=false`, default): explicit demo-flagged account → validation error "Demo accounts cannot be used for real payments."; account selection filters to non-demo accounts only; if only demo accounts exist → clear validation error (no fallback). Demo checkout (`allowDemoAccounts=true`, used only by demo seeder): selects/requires demo-flagged accounts only.
- `backend/app/Support/CheckoutService.php` accepts `allowDemoAccounts` (default false) and passes it to the resolver; no production caller sets it.
- `backend/app/Http/Controllers/Api/DemoController.php` creates/marks demo-seeded payment accounts as `is_demo=true` and passes `allowDemoAccounts=true` for demo sales; demo account names remain `Cash Drawer` / `Bank Account`.
- Demo wipe: `DemoController::wipeBranch()` deletes only `payment_accounts` rows where `branch_id` matches and `is_demo=true` (real accounts are not deleted).
- Void reversals still use the original `sale_payment` movement account (`SaleVoidService::voidRefundAccount()`).
- Tests: `SalePaymentLedgerTest` — 6 passed (24 assertions), including "Checkout fails when only a demo account exists" (demo-flagged "Cash Drawer"), "Checkout rejects an explicit demo-flagged account named like real account" ("Bank Account", `is_demo=true`), and "Checkout allows real account named Cash Drawer when not flagged demo". `SaleVoidReversalTest` — 3 passed.

**How existing accounts would be flagged before changing any records (plan only; no records changed):**
1. After the migration is applied (future, approved), all existing `payment_accounts` rows will have `is_demo=false` by default — so no real account becomes blocked and no existing account is silently treated as demo.
2. Before any demo wipe/reseed on a DB that may contain old demo accounts, run a READ-ONLY review query to identify candidates, e.g.: accounts named `Demo Cash Drawer`/`Demo Bank Account` (legacy demo naming), and accounts in branches with `demo_seeded_at` that are linked only to demo movements (`money_movements.source='demo'` or `reference`/`idempotency_key` starting with `DEMO-`/`demo-`) with no non-demo movements/payments.
3. Produce that candidate list for approval; only then flag by explicit IDs: `UPDATE payment_accounts SET is_demo=true WHERE id IN (...)` (scoped, reviewed IDs only). Do NOT flag by name alone and do NOT flag accounts that have any non-demo real payment/movement.
4. Until flagging is reviewed/applied, do not run demo wipe/seed against a DB that may contain real records.

**Current status:** existing demo accounts in any database are still unflagged (`is_demo` defaults false; migration not applied anywhere). They must be reviewed and explicitly flagged (approved ID list) before any real payments rely on this protection on that database. Do not migrate/seed/wipe/change any MySQL database until the live DB is confirmed.

### 2) Which database the local app connects to — VERIFIED

- `backend/.env`: `DB_HOST=db`, `DB_PORT=3306`, `DB_DATABASE=tms_erp`, `DB_USERNAME=tms_user`.
- `docker-compose.yml` defines a `db` service (mariadb:11.2, `MYSQL_DATABASE=tms_erp`, user `tms_user`) but that db service is **not running** in this environment.
- Host `db` does not resolve (`getent hosts db` → nothing). `php artisan db:show` (using `.env`) fails with `getaddrinfo for db failed`.
- The only reachable MySQL in this environment is local `127.0.0.1:3306` (mysqld 8.4.11). Its databases: `schoolcore`, `schoolcore_testing`, `torqueerp_stage*`, `torqueerp_test` — **no `tms_erp`**, and **no `tms_user`** (only root/system users).
- With env overrides `DB_HOST=127.0.0.1 DB_DATABASE=torqueerp_test DB_USERNAME=root DB_PASSWORD=` the app connects (924 tables). Therefore the real data present on this host lives in **`torqueerp_test` on `127.0.0.1:3306`**, not the `tms_erp` the `.env` claims. The `.env`/compose target (`tms_erp@db:3306`) is the intended compose setup, but it is not currently reachable/running here.
- No migration was applied to any live database.

## Decisions

- Reference is `docs/design/tms-dashboard-final.html` (spec only). Never port fake/sample data; no "Sample data" labels or hard-coded figures. Demo seed/wipe stays admin-only and wipes only demo records.
- Money rules: money in/out exclude transfers and opening balances; `opening_balance_minor` is exposed separately; cash position = `opening_balance_minor + money_in − money_out`; forecast excludes opening balances and one-off adjustments (`adjustment_in`/`adjustment_out`).
- Real payments must never post to a demo account. Demo is determined by `payment_accounts.is_demo` (additive migration, default false; not applied to live DB). Resolver rejects demo-flagged accounts for real checkouts; demo seeder checkouts pass `allowDemoAccounts=true` and use demo-flagged accounts only. If only demo accounts exist for a real checkout, fail with a clear error; if no accounts exist, auto-create a real `Cash Drawer` (is_demo=false).
- Void reversals post exactly one `sale_void_refund` (out) for `paid_minor` to the same account as the original `sale_payment` movement (idempotency `void:{sale_id}`).
- Monthly sales target (Phase 3): stored per branch in the existing `settings` table, key `monthly_sales_target`, value is integer minor units in USD. Editable on the admin-only settings page (`/app/settings`) using the existing branch settings API; server-side permission checks (`branch.settings.view` / `branch.settings.manage`). Dashboard "Invoiced revenue" card shows the current calendar month (Africa/Harare, branch timezone) invoiced figure = non-voided sales total minus approved returns in that month, with a progress bar vs the target, labelled with the month; bar hidden when no target is set. This replaces "last 30 days" for that card only.
- Phase 2 cost fields: `unit_cost_minor` nullable on `products` and `sale_items` (snapshot). No backfill. Profit is computed only when `unit_cost_minor` is present; when missing show "Profit unavailable (no cost data)" / `line_profit_minor: null` — never treat missing cost as zero.
- No `migrate:fresh`, `db:wipe`, or demo wipe/seed against real data without approval. Do not apply migrations to any live database.

## Phase plan (remaining)

### Phase 4 — Missing features with migrations, APIs, permissions and data entry screens (DONE - code/tests only; no live DB migration)
Scope (per instruction): workshop jobs, tasks, reservations, transfers, assets, attendance and payroll date, payment method, customer requests.

**Exists (verified):**
- Workshop jobs: `backend/app/Models/ServiceJob.php`, `JobLabourLine.php`, `JobPartLine.php`; `backend/app/Http/Controllers/Api/JobController.php`; routes under `/api/branches/{branch}/jobs*` (list/store/show/update/addLabour/addPart/estimate/...); frontend `frontend/src/pages/app/JobsPage.tsx`; tests exist (`ServiceJobTest`, `WorkshopJobTest`).
- Tasks: `backend/app/Models/Task.php`, `TaskEvent.php`, `TaskCompletion.php`; `TaskController`; routes `/tasks*` (CRUD/complete/cancel); frontend `TasksPage.tsx`; tests exist.
- Reservations: `backend/app/Models/Reservation.php` (+ payments/notification deliveries); `ReservationController` + public site reservation routes; frontend `ReservationsPage.tsx`; tests exist (`ReservationTest`, `ReservationPaymentTest`).
- Stock transfers: `backend/app/Models/StockTransfer.php`; `StockTransferController`; routes `/stock-transfers*` (store/dispatch/in-transit/receive/cancel) with `branch.transfers.*` permissions; frontend `TransfersPage.tsx`; tests exist. (Money transfer also exists at `POST /transfers`.)
- Assets: `backend/app/Models/Asset.php`, `AssetMaintenance.php`; `AssetController`; routes `/assets*` (CRUD/maintenance/dispose/depreciation) with `branch.assets.*`; frontend `AssetsPage.tsx`; tests exist.
- Attendance: `backend/app/Models/AttendanceRecord.php`; `AttendanceController` (index/store) with `branch.hr.*`; frontend HR page (`HrRecordsPage.tsx`) covers leave/attendance/disciplinary.
- Payroll date: payroll periods include `pay_date` (`PayrollPeriod` model/factory/controller; create form and list show Pay date) and payroll runs/payments exist (`PayrollPage.tsx`). No gap found for "payroll date".
- Payment method: `backend/app/Support/PaymentMethods.php`, `PaymentMethodController` (GET/PATCH `/payment-methods`) with `branch.sales.view` / `branch.settings.manage`; POS uses it. No dedicated data-entry screen added (API exists; reference shows payment mix as dashboard output, not a required separate screen). Settings page remains generic key/value for allowed keys.
- Stocktakes also exist (`Stocktake*`, routes, tests).

**Phase 4 change made (customer requests / missed sales):**
- Added additive migration `backend/database/migrations/2026_12_28_000003_create_customer_requests_table.php` (not applied to any live DB). Fields: branch/customer/product(optional), requested_name, vehicle_make, vehicle_model, was_in_stock, quantity, notes, status (open/fulfilled/dismissed), requested_at, actor_id, timestamps. No DB-specific SQL.
- Added `App\Models\CustomerRequest`, `CustomerRequestController` (index/store with branch-scoped validation), routes `GET/POST /api/branches/{branch}/customer-requests` guarded by `branch.sales.view` / `branch.sales.create` (reused existing permissions; no permission/role schema change).
- Added frontend data-entry screen `frontend/src/pages/app/CustomerRequestsPage.tsx` (log part + vehicle make/model + was-in-stock + list), route `/app/customer-requests`, and nav entry "Missed sales".
- Added feature test `backend/tests/Feature/Sales/CustomerRequestTest.php` (create/list incl. vehicle make/model/was_in_stock, permission deny, branch isolation) — passes on SQLite.

**Phase 4 gap fixes (from opencode-dashboard-prompt.md "Missing features" field check):**
- Workshop jobs "waiting for parts" linked to the part: added additive migration `2026_12_28_000004_add_service_date_and_waiting_parts_fields.php` (`service_jobs.waiting_part_line_id` FK to `job_part_lines`, nullable; not applied). Added `ServiceJob::STATUS_WAITING_FOR_PARTS` + `waiting_part_line_id`/relation; `JobService::updateJob()` transitions to `waiting_for_parts` (requires an existing part line on the job) and resumes to `in_progress`; cancel allows waiting_for_parts. Job API payload exposes `waiting_part_line_id`/`waiting_part`. Jobs UI can mark a job waiting for a selected part and resume it. No new duplicate job module.
- Assets service dates: same migration adds `assets.next_service_due` (nullable date, indexed with branch/status; not applied). Asset model/controller/service accept/store/return `next_service_due`; Assets UI includes next service due field/display.
- Confirmed already present (no code change): reservation expiry (`reservations.expires_at` + `ReservationService` expiry handling); stock transfer statuses (`draft/dispatched/in_transit/received/cancelled` model/service/routes/UI); payment method saved on each sale (`payments.method`, stored by checkout/payment flows, exposed in sale payload); attendance records + payroll period `pay_date` (model/API/UI).

**Still to confirm on MySQL/MariaDB (tests ran on SQLite):**
- New migrations `2026_12_28_000003_create_customer_requests_table.php` and `2026_12_28_000004_add_service_date_and_waiting_parts_fields.php` use standard Laravel schema types/foreign keys only; not executed against MySQL/MariaDB here (no live DB changed).
- Existing money-movement/dashboard SQL that uses driver-specific date/aggregation branches was not changed in Phase 4; prior MySQL verification note from progress still applies.

### Phase 5 — Demo seeder covering every panel, with identifiable demo records and admin-only wipe (DONE - code/tests only; no live DB migration/seed/wipe)
**Done:**
- Fixed `DemoComprehensiveSeedingTest` / `DemoBranchScopingTest` failures (root causes): demo seeder used `customer_deposits` table that is not in migrations; wipe deleted demo payment accounts but left demo money movements (FK); wipe also deleted demo-created branches after `wipeBranch()` in a way that left FK/leftover state in the system-wipe path; reservation expiring-today assertion queried encrypted `customer_email` via raw SQL.
- `DemoController` wipe now: treats `customer_deposits` as optional (`Schema::hasTable`); deletes demo money movements by demo markers + by demo sale/return source ids before deleting demo-flagged payment accounts; detaches only demo-customer links on demo-marked records; protects real products/customers referenced by non-demo records; deletes demo payroll accrual expense rows (`Payroll accrual run %`) only when no non-demo payslips remain; removes demo-created branches only when no real data remains (and purges remaining demo scaffold rows for empty demo-created branches).
- Demo seed covers dashboard needs: 12 months of demo sales (with `unit_cost_minor` on items and mixed payment methods), monthly sales target (`monthly_sales_target`), customer requests (missed/in-stock, vehicle make/model), overdue task, expiring reservation (today), overdue supplier bill, asset with overdue `next_service_due`, workshop job in `waiting_for_parts` linked to a part line, and an in-transit stock transfer. Demo records remain identifiable (`is_demo` accounts, `DEMO-*` refs/keys, `Demo:`/`Demo %` markers, `demo_seeded_at`).
- Added test coverage that wipe removes only demo records and preserves real records (real product/category/unit/customer, real non-demo payment account, real sale + sale item + real stock level after sale remain after wipe). Assertions not weakened; FK constraints remain enabled.

**Verification (local, no live DB):**
- `cd backend && php artisan test --filter=DemoComprehensiveSeedingTest` — PASS (2 tests, 146 assertions).
- `cd backend && php artisan test --filter=DemoBranchScopingTest` — PASS (3 tests, 22 assertions).
- `cd backend && php artisan test` — PASS (436 tests, 3568 assertions, 1 skipped).
- `npm --prefix frontend run typecheck` — PASS.

**Not done / cautions:**
- No migration applied to any live DB; no demo seed/wipe run against any non-test DB.
- Existing environment mismatch remains (see “Which database the local app connects to” above): `.env` points to unreachable compose `db`/`tms_erp`; real host data appears in `torqueerp_test` on `127.0.0.1`. Do not migrate/seed/wipe until the target DB is confirmed.

### Phase 6 — Dashboard API endpoints with tests
**Exists:** `GET /api/branches/{branch}/dashboard/v2` (`DashboardMetricsController`/`DashboardMetricsService`) returns finance_metrics (now includes monthly invoiced revenue/target/progress/month label), inventory_intelligence (reorder, ageing, ABC), cash_forecast, data_quality, windows/capabilities. `GET /api/branches/{branch}/finance/metrics`, analytics endpoints (`/analytics/financial`, `/analytics/revenue-forecast`), report endpoints. Tests: `DashboardV2Test` (reorder/ageing/ABC/forecast/insufficient-data/permission-branch scoping), analytics/report tests.
**Missing / to verify (map to reference):** attention-lane items ("Do today / This week / On track": overdue tasks, reservations expiring today, parts to reorder, money-in mismatch, jobs waiting for parts, payroll due, supplier bills, asset needs service, customers to win back, stock transfers in transit, staff in today, all data synced) — determine which are already derivable from existing endpoints vs need a dedicated dashboard/attention endpoint; most sold items / top earners / daily sales (14 days) / payment mix / vehicles asked about most / missed sales (asked for, not in stock) / stock that is selling / units sold by category / products with recent sales — add only endpoints the reference needs, with tests. Reuse existing services.

### Phase 7 — The full React UI as in the reference (including sidebar, tabs, attention columns, charts, sliders and forecast)
**Exists:** `AppShell` sidebar nav + pages: Dashboard (`DashboardPage.tsx`, stat cards + top reorder list), Analytics, Inventory intelligence, POS, Sales, Products, Stock, Transfers, Jobs, Tasks, Assets, Employees, HR, Payroll, Reservations, Customers, Loyalty, Sync, Users, Audit, Settings (new). `IntelligenceCharts.tsx` exists.
**Missing / to verify:** rebuild the dashboard to match `docs/design/tms-dashboard-final.html` (sidebar/brand match, Overview/Sales-and-demand/Inventory tabs or equivalent structure, KPI cards per reference, "What needs your attention" 3-column lanes, "Cash in 30 days" forecast with slider + "Count invoiced sales only" + dashed cash target, "Why there is a loss", charts/sections listed in the reference: Most sold items, Top earners, Daily sales last 14 days, How customers pay, Vehicles asked about most, Missed sales asked for not in stock, Stock that is selling, Units sold by category, Products with recent sales). Use real data only; show "Profit unavailable (no cost data)" where cost missing. Keep nav/permissions consistent.

### Phase 8 — Verification against the "Done when" list
**Status:** "Done when" list not found in repo docs (searched `docs/`); the original `opencode-dashboard-prompt.md` was not found on disk. Reconfirm the exact "Done when" checklist (likely in the original prompt) before final verification. Verification must include: full backend suite, frontend typecheck/build/lint as applicable, and the two open checks above still passing.

## Next action (pending approval)
- Phase 4 complete (code/tests/docs). Stop before Phase 5.
- Await approval before Phase 5 (demo seeder covering every panel, identifiable demo records, admin-only wipe). Do not wipe/seed real data.
- Do not apply migrations to any live database.
