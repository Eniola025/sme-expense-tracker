const express = require('express');
const router = express.Router();
const { db } = require('../db/database');

// GET /api/categories — list all categories with entry counts + totals
router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT c.id, c.name, c.color, c.created_at,
      COUNT(e.id) AS entry_count,
      COALESCE(SUM(e.amount), 0) AS total_spent
    FROM categories c
    LEFT JOIN entries e ON e.category_id = c.id
    GROUP BY c.id
    ORDER BY c.name ASC
  `).all();
  res.json(rows);
});

// POST /api/categories — create a category
router.post('/', (req, res) => {
  const { name, color } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Category name is required' });
  try {
    const info = db.prepare('INSERT INTO categories (name, color) VALUES (?, ?)')
      .run(name.trim(), color || '#12805c');
    res.status(201).json(db.prepare('SELECT * FROM categories WHERE id = ?').get(info.lastInsertRowid));
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'A category with this name already exists' });
    }
    res.status(500).json({ error: 'Could not create category' });
  }
});

// PUT /api/categories/:id — rename / recolor a category
router.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Category not found' });
  const { name, color } = req.body;
  try {
    db.prepare('UPDATE categories SET name = ?, color = ? WHERE id = ?')
      .run((name && name.trim()) || existing.name, color || existing.color, req.params.id);
    res.json(db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id));
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'A category with this name already exists' });
    }
    res.status(500).json({ error: 'Could not update category' });
  }
});

// DELETE /api/categories/:id — blocked if entries still reference it
router.delete('/:id', (req, res) => {
  const inUse = db.prepare('SELECT COUNT(*) AS c FROM entries WHERE category_id = ?').get(req.params.id).c;
  if (inUse > 0) {
    return res.status(409).json({
      error: `Cannot delete — ${inUse} expense entr${inUse === 1 ? 'y' : 'ies'} still use this category`
    });
  }
  const info = db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Category not found' });
  res.json({ success: true });
});

module.exports = router;
