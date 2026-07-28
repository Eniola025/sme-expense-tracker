const express = require('express');
const path = require('path');

const { initDb } = require('./db/database');
const categoriesRouter = require('./routes/categories');
const entriesRouter = require('./routes/entries');
const reportsRouter = require('./routes/reports');

async function start() {
  await initDb(); // sql.js loads its WASM module asynchronously — wait for it before serving requests

  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  app.use('/api/categories', categoriesRouter);
  app.use('/api/entries', entriesRouter);
  app.use('/api/reports', reportsRouter);

  app.get('/healthz', (req, res) => res.json({ status: 'ok' }));

  // SPA fallback — anything that isn't an API route or static file gets index.html
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`SME Naira Expense Tracker running at http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
