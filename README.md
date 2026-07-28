# Naira Expense Tracker — SME Edition

A lightweight expense tracker built for small and medium Nigerian businesses. Log expenses, group them into categories, and see where the money is actually going — in Naira, with proper reports.

**Stack:** Node.js + Express (API) · SQLite via `sql.js` (pure JS/WebAssembly — no native compiler needed) · Plain HTML/CSS/JavaScript (frontend, no build step) · Chart.js (charts).

---

## Features

- **Entries** — add, edit, delete expense entries (description, amount, category, payment method, date). Filter by category, date range, or search text.
- **Categories** — create/edit/delete spend categories with a color tag. Categories in use can't be deleted (protects your data integrity).
- **Reports** — total spend, average per entry, top category, a monthly spend trend chart, a spend-by-category breakdown chart, and one-click **CSV export**.
- Seeded on first run with 7 sample categories and 6 sample entries, so the dashboard isn't empty out of the box — delete them anytime.
- Fully responsive: works as a desktop dashboard or a mobile-friendly single-hand layout.

---

## Project structure

```
sme-expense-tracker/
├── server.js              # Express app entry point
├── db/
│   └── database.js        # SQLite schema, seed data, connection
├── routes/
│   ├── categories.js       # /api/categories
│   ├── entries.js          # /api/entries
│   └── reports.js          # /api/reports/summary
├── public/                 # static frontend, served directly by Express
│   ├── index.html
│   ├── css/style.css
│   └── js/{format,api,app}.js
├── data/                   # expenses.db is created here on first run (gitignored)
├── package.json
└── .env.example
```

---

## Running it locally

**Requirements:** Node.js 18+ (no separate database install needed — SQLite runs as pure JS/WebAssembly via `sql.js`, so there's no native compiler or Python/Visual Studio Build Tools required, even on Windows).

```bash
git clone <this-repo-url>
cd sme-expense-tracker
npm install
npm start
```

Then open **http://localhost:3000**.

That's it — no build step, no separate frontend server, no Postgres to configure. The SQLite database file is created automatically at `data/expenses.db` the first time you run it, seeded with sample categories and entries.

To reset all data, just delete `data/expenses.db` and restart the server.

---

## API reference

All endpoints return JSON.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/categories` | List categories with entry counts + totals |
| POST | `/api/categories` | Create a category — `{ name, color }` |
| PUT | `/api/categories/:id` | Update a category |
| DELETE | `/api/categories/:id` | Delete a category (fails if entries reference it) |
| GET | `/api/entries?category_id=&from=&to=&q=` | List entries, with optional filters |
| POST | `/api/entries` | Create an entry — `{ category_id, description, amount, entry_date, payment_method }` |
| PUT | `/api/entries/:id` | Update an entry |
| DELETE | `/api/entries/:id` | Delete an entry |
| GET | `/api/reports/summary?from=&to=` | Totals, spend-by-category, spend-by-month |
| GET | `/healthz` | Health check (used by most hosting platforms) |

---

## Deploying (free tier — ~5 minutes)

The app is a single Node service (API + static frontend together), so it deploys as **one** web service — no separate frontend/backend hosting needed.

### Option A — Render (recommended, simplest)

1. Push this repo to GitHub.
2. Go to [render.com](https://render.com) → **New → Web Service** → connect your repo.
3. Settings:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Instance type:** Free
4. Deploy. Render gives you a public URL like `https://your-app.onrender.com`.

> Note: Render's free tier uses an *ephemeral* filesystem — the SQLite file resets on redeploys/restarts after idling. Fine for a demo/portfolio deployment. For production use with persistent data, either upgrade to a Render paid instance with a persistent disk, or swap in Postgres (see below).

### Option B — Railway

1. [railway.app](https://railway.app) → **New Project → Deploy from GitHub repo**.
2. Railway auto-detects Node and runs `npm install && npm start`.
3. Add a **Volume** mounted at `/app/data` if you want the SQLite file to persist across deploys.

### Swapping SQLite for Postgres (optional, for production persistence)

The schema in `db/database.js` is intentionally simple (2 tables, no SQLite-specific features beyond `AUTOINCREMENT`/`strftime`). To move to Postgres:

1. Replace `sql.js` with `pg`.
2. Recreate the two tables (`categories`, `entries`) using the same columns.
3. Swap `strftime('%Y-%m', entry_date)` in `routes/reports.js` for Postgres's `to_char(entry_date, 'YYYY-MM')`.
4. Everything else (routes, frontend) stays the same — the API contract doesn't change.

---

## Design notes

- Amounts are stored as plain numbers (Naira, not kobo) for simplicity — fine for typical SME expense sizes. If you need kobo-level precision, store amounts as integer kobo and divide by 100 for display.
- The frontend is deliberately framework-free (no React/build step) so `npm install` only needs two packages and there's nothing to compile — keeps the "runnable repo" deliverable as close to zero-friction as possible.
- Deleting a category that still has entries is blocked, not silently cascaded — protects historical expense data from disappearing by accident.

---

## License

MIT — use it, adapt it, ship it.
