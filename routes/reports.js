const express = require('express');
const router = express.Router();
const { db } = require('../db/database');

// GET /api/reports/summary?from=&to= — totals, category breakdown, monthly trend
router.get('/summary', (req, res) => {
  const { from, to } = req.query;
  const conditions = [];
  const params = [];
  if (from) { conditions.push('entry_date >= ?'); params.push(from); }
  if (to) { conditions.push('entry_date <= ?'); params.push(to); }
  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const totals = db.prepare(`
    SELECT COUNT(*) AS entry_count,
      COALESCE(SUM(amount), 0) AS total,
      COALESCE(AVG(amount), 0) AS avg_amount
    FROM entries ${whereClause}
  `).get(...params);

  const joinCondition = conditions.length
    ? `ON e.category_id = c.id AND ${conditions.join(' AND ')}`
    : 'ON e.category_id = c.id';

  const byCategory = db.prepare(`
    SELECT c.id, c.name, c.color,
      COUNT(e.id) AS entry_count,
      COALESCE(SUM(e.amount), 0) AS total
    FROM categories c
    LEFT JOIN entries e ${joinCondition}
    GROUP BY c.id
    ORDER BY total DESC
  `).all(...params);

  const byMonth = db.prepare(`
    SELECT strftime('%Y-%m', entry_date) AS month, COALESCE(SUM(amount), 0) AS total
    FROM entries ${whereClause}
    GROUP BY month
    ORDER BY month ASC
  `).all(...params);

  res.json({ totals, byCategory, byMonth });
});

module.exports = router;
