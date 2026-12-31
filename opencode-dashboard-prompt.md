# Task: build the new TMS dashboard in our Laravel + React system

Project root: `/opt/lampp/htdocs/TMS_ERP`
Design reference: `frontend/public/website/tms-dashboard-final.html`

Rebuild our `/app` dashboard so it looks and behaves like the reference file, using real data from our system. Read the whole reference file first.

> Later decisions recorded in `docs/dashboard-progress.md` override this file where they differ (for example, the sales target card uses the current calendar month).

## Ground rules

1. The reference is the specification for layout, colours and interaction. It is NOT a data source. Never copy its numbers, product list or generated sales into the app. Its `sales()` function and `price`, `pop` and hash helpers are fake data generators and must not be ported.
2. No "Sample data" labels, dashed sample borders or "Hide sample data" button anywhere.
3. The reference sits in `public/`, so anyone on the web could open it, and it contains real business figures. First move it to `docs/design/`, and check it is not in any build output.
4. Work on a new git branch. Do not run `migrate:fresh`, `db:wipe`, demo wipe or demo seed against any database with real data. New migrations must be additive.
5. Reuse existing models, services, routes, components and permissions (for example `FinanceMetricsService` and the current reorder logic). Do not create duplicates.
6. Keep every existing feature working.

## Phase 0: inspect and report, then STOP

Before writing code, inspect the backend, frontend, database schema, seeders and routes. Give me a table with one row per dashboard item: what already exists, what is partly there, what is missing, and which files and migrations you will touch. List any questions. Wait for my approval.

## Design system

Implement as CSS variables or Tailwind theme values, following what the project already uses.

| Token | Light | Dark |
|---|---|---|
| Page background | `#edf2f2` | `#091718` |
| Card | `#ffffff` | `#112426` |
| Text | `#0d2b2b` | `#e8f3f2` |
| Muted text | `#587070` | `#94adac` |
| Lines | `#d5e2e1` | `#233f40` |
| Teal | `#0f7c78` | `#34bab0` |
| Amber | `#e08a0b` | `#f5a83c` |
| Red | `#c7372b` | `#f4796a` |
| Green | `#178752` | `#4ccf8b` |

- Fixed colours: header `#082f2e`; sidebar `#062524` with text `#cde2e0`, group labels `#76a3a0`, active and hover `#0f7c78`; cash card gradient 135deg `#0f6f6b` to `#083c3a`; loss card `#a92d23`. Text on these is white.
- Fonts: Barlow for body (15px), Barlow Condensed 600/700 for headings and figures. Self-host them. Use tabular numbers.
- Figures: cash 68px, sales and loss 52px, others 34px. Smaller on phones (52px and 28px).
- Cards: 12px radius, 1px border, 18px padding, shadow `0 8px 24px -18px #0008`.
- Layout: 12-column grid, 14px gap, content max width 1280px, sidebar 215px.
- Under 900px: one column (small KPI cards two per row), lanes stack, sidebar becomes a horizontal scrolling strip, no sideways page scroll.
- Use the app's existing theme selector for light and dark.
- Keep visible keyboard focus. Never rely on colour alone to show meaning.

## Sidebar

Groups and items, using React Router links in the same tab (the reference opens new tabs; don't copy that):

- Overview: Dashboard, Financial analytics, Inventory intelligence
- Sales: POS, Sales history, Online reservations, Customers, Loyalty and win-back
- Stock: Products, Catalogue search, Stock, Stock transfers
- Operations: Workshop jobs, Tasks, Assets and maintenance
- People: Employees, HR records, Payroll
- System: Users and roles, Sync center

Keep the existing header functions (Jump to, branch selector, website link, sign out). Below them: business name, selected branch, today's date, then tabs **Overview**, **Sales and demand**, **Inventory**.

## Overview tab

Row 1 (widths out of 12):
- **Cash on hand** (5): large figure, projected cash in 30 days, bills due within 30 days.
- **Invoiced sales, last 30 days** (4): progress bar against a monthly branch target. Add the target as a branch setting; hide the bar if none is set.
- **Profit or loss** (3): revenue minus expenses. Red card titled "Loss" when negative, green card titled "Profit" when zero or more. Show the expenses figure.

Row 2 (3 each): Money in (green), Money out (red), Stock value, Customers owe you. Show the period on each.

**What needs your attention** (12): three columns with a 4px coloured top border. Each item is a clickable card with a large number, title, one line of detail and, for "x of y" items, small segment bars. Hide items with a count of zero and show a short message in an empty column.

| Column | Item | Rule |
|---|---|---|
| Do today (red) | Overdue tasks | overdue out of due |
| Do today | Reservations expiring today | out of those awaiting collection |
| Do today | Parts to reorder | available below reorder point |
| Do today | Check the cash figures | only when the reconciliation below fails |
| This week (amber) | Jobs waiting for parts | out of open workshop jobs |
| This week | Payroll due | next pay date within 7 days |
| This week | Supplier bills | unpaid, due within 30 days |
| This week | Assets needing service | service due within 7 days or overdue |
| This week | Customers to win back | bought before, nothing in 90 days |
| On track (green) | Stock transfers in transit | count |
| On track | Staff in today | present out of scheduled |
| On track | Data sync | last sync time |

Items must move to a more urgent column when they are no longer on track (for example, a failed or stale sync goes to Do today). Overdue bills and overdue payroll also go to Do today.

**Cash in 30 days** (7): line and area chart with hover tooltip, dashed cash target line, checkbox "Count invoiced sales only", and a slider "What if daily money in changes by" from -100% to +100% in steps of 10. Follow the assumptions in our existing cash forecast. Scale the y-axis to the data.

**Why there is a loss** (5): bars for Sales, Expenses, and Loss or Profit.

## Sales and demand tab

**Most sold items** (12)
- Slider "Show top N items": 5 to 20, default **15**; shortcuts 5, 8, 15, 20.
- Slider "Over the past N days": 1 to 365, default **30**; shortcuts 7, 10, 22, 30, 90, 1 year.
- Vertical columns, units above, product code rotated below. Selected column is amber.
- Selecting a column shows name, units, units per day, revenue, profit and stock available.

**Top earners** (12), controlled by the same two sliders
- Toggle Revenue / Profit, with a total for the items shown.
- Horizontal bars. In Revenue view each bar is split: cost in teal, profit in green at 55% opacity, with a legend.
- Selecting an item opens the Inventory tab with its code in the search box.

Then:
- **Daily sales, last 14 days** (7): columns with tooltips, including zero-sales days.
- **How customers pay** (5): USD cash, EcoCash, card swipe, ZiG and any other method we support, as percentages in the base currency.
- **Vehicles asked about most** (6): make and model, last 30 days.
- **Missed sales: asked for, not in stock** (6): part and number of requests, last 30 days.

## Inventory tab

- **Stock that is selling** (4): donut of products sold in the last 30 days out of all tracked products.
- **Units sold by category** (8): horizontal bars, last 30 days, using our real categories.
- **Products with recent sales** (12): search, sortable columns (code, name, available, sold in 30 days, days of stock). Days of stock is red if below the reorder point, amber if over 180 days, otherwise green. Explain this under the table.

## Calculation rules

- Money is stored in minor units. Format it as currency everywhere. Our current page shows raw cents (451150 instead of $4,511.50); fix that.
- Use the Africa/Harare timezone. Exclude voided sales and subtract returns.
- Available = on hand minus reserved.
- Reorder point = average daily sales over 30 days x (7 days lead time + 14 days cover). Suggested order = shortfall rounded up. Never mark a zero suggestion as "Plan reorder".
- Profit per product needs the unit cost saved on each sale line at the time of sale. Add it if missing. For old sales with no cost, leave them out of profit and say so in a footnote.
- **Cash reconciliation:** the current page shows money in $7,334.80, money out $1,288.50 and cash $4,511.50. The difference equals invoiced revenue ($1,534.80). Find out why (possible double counting or opening balance), explain it to me, and fix the root cause. Add a test. Do not adjust numbers just to make them match.

## Missing features

Build whatever Phase 0 shows is missing, with migration, model, API, permissions and a simple create/edit screen so staff can enter real records:

- Workshop jobs, including a "waiting for parts" status linked to the part
- Tasks with due dates
- Online reservations with expiry
- Stock transfer statuses
- Assets with service dates
- Attendance and payroll pay date
- Payment method on each sale
- Customer requests at the POS: vehicle make and model, part asked for, whether it was in stock. This feeds "Vehicles asked about" and "Missed sales"
- Monthly sales target per branch

## API, security and performance

- Add dashboard endpoints (overview, sales, inventory) with authentication, branch scoping and validation (`days` 1-365, `limit` 5-20).
- Enforce roles on the server. Users without finance or payroll permission must not receive those figures.
- Aggregate in the database, avoid N+1 queries, add needed indexes, and cache briefly per branch and filter.
- In React, debounce the sliders, cancel stale requests, and give every panel loading, empty and error states.

## Demo data

- Extend our existing demo seeder so every panel has realistic data: 12 months of sales with costs and payment methods, plus records for every feature above, including some overdue and expiring items.
- Demo records must be identifiable so "Wipe demo data" removes only them.
- Move the Seed and Wipe buttons to an admin-only settings page with confirmation, and disable them in production.

## Delivery order

After I approve Phase 0: (1) migrations and missing features, (2) seeder, (3) dashboard APIs with tests, (4) React UI, (5) verification. Stop after each phase with a short summary.

## Done when

- Backend tests cover the calculations, permissions and branch scoping, and they pass.
- The frontend builds without errors and the browser console is clean.
- Checked in light and dark, desktop and phone width, with demo data and with an empty database.
- No hard-coded figures in the dashboard.
- You list anything you could not finish or had to assume.
