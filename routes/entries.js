const express = require('express');
const router = express.Router();
const { db } = require('../db/database');

const ENTRY_SELECT = `
  SELECT e.*, c.name AS category_name, c.color AS category_color
  FROM entries e JOIN categories c ON c.id = e.category_id
`;

// GET /api/entries?category_id=&from=&to=&q= — list with optional filters
router.get('/', (req, res) => {
  const { category_id, from, to, q } = req.query;
  let sql = `${ENTRY_SELECT} WHERE 1=1`;
  const params = [];
  if (category_id) { sql += ' AND e.category_id = ?'; params.push(category_id); }
  if (from) { sql += ' AND e.entry_date >= ?'; params.push(from); }
  if (to) { sql += ' AND e.entry_date <= ?'; params.push(to); }
  if (q) { sql += ' AND e.description LIKE ?'; params.push(`%${q}%`); }
  sql += ' ORDER BY e.entry_date DESC, e.id DESC';
  res.json(db.prepare(sql).all(...params));
});

// POST /api/entries — create an entry
router.post('/', (req, res) => {
  const { category_id, description, amount, payment_method, entry_date } = req.body;

  if (!category_id) return res.status(400).json({ error: 'Category is required' });
  if (!description || !description.trim()) return res.status(400).json({ error: 'Description is required' });
  const amt = Number(amount);
  if (!amt || amt <= 0) return res.status(400).json({ error: 'Amount must be a positive number' });
  if (!entry_date) return res.status(400).json({ error: 'Date is required' });

  const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(category_id);
  if (!category) return res.status(400).json({ error: 'Selected category does not exist' });

  const info = db.prepare(`
    INSERT INTO entries (category_id, description, amount, payment_method, entry_date)
    VALUES (?, ?, ?, ?, ?)
  `).run(category_id, description.trim(), amt, payment_method || 'cash', entry_date);

  res.status(201).json(db.prepare(`${ENTRY_SELECT} WHERE e.id = ?`).get(info.lastInsertRowid));
});

// PUT /api/entries/:id — update an entry
router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM entries WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Entry not found' });

  const { category_id, description, amount, payment_method, entry_date } = req.body;
  if (category_id) {
    const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(category_id);
    if (!category) return res.status(400).json({ error: 'Selected category does not exist' });
  }

  db.prepare(`
    UPDATE entries SET category_id = ?, description = ?, amount = ?, payment_method = ?, entry_date = ?
    WHERE id = ?
  `).run(
    category_id || existing.category_id,
    (description && description.trim()) || existing.description,
    amount ? Number(amount) : existing.amount,
    payment_method || existing.payment_method,
    entry_date || existing.entry_date,
    req.params.id
  );

  res.json(db.prepare(`${ENTRY_SELECT} WHERE e.id = ?`).get(req.params.id));
});

// DELETE /api/entries/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM entries WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Entry not found' });
  res.json({ success: true });
});

module.exports = router;
