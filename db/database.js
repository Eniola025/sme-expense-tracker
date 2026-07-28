const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'expenses.db');

let sqljsDb = null; // the raw sql.js Database instance, set once initDb() resolves

function saveToDisk() {
  const bytes = sqljsDb.export();
  fs.writeFileSync(DB_FILE, Buffer.from(bytes));
}

// A tiny wrapper that mimics the subset of the better-sqlite3 API our routes
// use (db.exec / db.prepare().get()/.all()/.run() / db.transaction), so the
// rest of the codebase doesn't need to know which SQLite binding is underneath.
const db = {
  exec(sql) {
    sqljsDb.exec(sql);
    saveToDisk();
  },

  prepare(sql) {
    return {
      get(...params) {
        const stmt = sqljsDb.prepare(sql);
        stmt.bind(params);
        const row = stmt.step() ? stmt.getAsObject() : undefined;
        stmt.free();
        return row;
      },
      all(...params) {
        const stmt = sqljsDb.prepare(sql);
        stmt.bind(params);
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        stmt.free();
        return rows;
      },
      run(...params) {
        const stmt = sqljsDb.prepare(sql);
        stmt.bind(params);
        stmt.step();
        stmt.free();
        const idResult = sqljsDb.exec('SELECT last_insert_rowid() AS id');
        const lastInsertRowid = idResult.length ? idResult[0].values[0][0] : undefined;
        const changes = sqljsDb.getRowsModified();
        saveToDisk();
        return { lastInsertRowid, changes };
      }
    };
  },

  // Mirrors better-sqlite3's db.transaction(fn) shape closely enough for our
  // seed-data use case: returns a function that runs fn(rows) then persists once.
  transaction(fn) {
    return (rows) => {
      fn(rows);
      saveToDisk();
    };
  }
};

async function initDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

  const SQL = await initSqlJs();
  sqljsDb = fs.existsSync(DB_FILE)
    ? new SQL.Database(fs.readFileSync(DB_FILE))
    : new SQL.Database();

  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#12805c',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'cash',
      entry_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE INDEX IF NOT EXISTS idx_entries_date ON entries(entry_date);
    CREATE INDEX IF NOT EXISTS idx_entries_category ON entries(category_id);
  `);

  const { c: categoryCount } = db.prepare('SELECT COUNT(*) AS c FROM categories').get();
  if (categoryCount === 0) {
    const seedCategories = [
      ['Inventory & Stock', '#12805c'],
      ['Rent & Utilities', '#e0913f'],
      ['Staff Salaries', '#3f6fe0'],
      ['Transport & Logistics', '#d9534f'],
      ['Marketing', '#8b5fbf'],
      ['Equipment & Maintenance', '#2f9e6e'],
      ['Miscellaneous', '#6b7785']
    ];
    const insertCategory = db.prepare('INSERT INTO categories (name, color) VALUES (?, ?)');
    const insertManyCategories = db.transaction((rows) => rows.forEach((r) => insertCategory.run(...r)));
    insertManyCategories(seedCategories);

    const cats = db.prepare('SELECT id, name FROM categories').all();
    const byName = Object.fromEntries(cats.map((c) => [c.name, c.id]));
    const today = new Date();
    const iso = (d) => d.toISOString().slice(0, 10);
    const daysAgo = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return iso(d); };

    const sampleEntries = [
      [byName['Inventory & Stock'], 'Restocked packaging materials', 45000, 'transfer', daysAgo(2)],
      [byName['Rent & Utilities'], 'Shop rent — monthly', 120000, 'transfer', daysAgo(5)],
      [byName['Staff Salaries'], 'Salary — sales assistant', 60000, 'transfer', daysAgo(6)],
      [byName['Transport & Logistics'], 'Dispatch rider fees', 8500, 'cash', daysAgo(1)],
      [byName['Marketing'], 'Instagram ad boost', 15000, 'card', daysAgo(3)],
      [byName['Miscellaneous'], 'Office snacks', 4200, 'cash', daysAgo(1)]
    ];
    const insertEntry = db.prepare(`
      INSERT INTO entries (category_id, description, amount, payment_method, entry_date)
      VALUES (?, ?, ?, ?, ?)
    `);
    const insertManyEntries = db.transaction((rows) => rows.forEach((r) => insertEntry.run(...r)));
    insertManyEntries(sampleEntries);
  }
}

module.exports = { db, initDb };
