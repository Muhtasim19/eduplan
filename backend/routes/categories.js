// routes/categories.js
// Create, read, update and delete (CRUD) the user's own categories.

const express = require('express');
const db = require('../database');
const { requireLogin } = require('./auth');

const router = express.Router();
router.use(requireLogin);

// Finds one category, but only if it belongs to the logged-in user.
function findCategory(categoryID, userID) {
  return db.prepare('SELECT * FROM Categories WHERE categoryID = ? AND userID = ?')
    .get(categoryID, userID);
}

// GET /api/categories
router.get('/', (req, res) => {
  const categories = db.prepare('SELECT * FROM Categories WHERE userID = ? ORDER BY categoryName')
    .all(req.session.userID);
  res.json(categories);
});

// POST /api/categories  { categoryName, color }
router.post('/', (req, res) => {
  const name = (req.body.categoryName || '').trim();
  const color = req.body.color || '#3b82f6';
  if (!name) return res.status(400).json({ error: 'Category name is required.' });

  const result = db.prepare('INSERT INTO Categories (userID, categoryName, color) VALUES (?, ?, ?)')
    .run(req.session.userID, name, color);
  res.json(findCategory(result.lastInsertRowid, req.session.userID));
});

// PUT /api/categories/:id  { categoryName, color }
router.put('/:id', (req, res) => {
  const category = findCategory(req.params.id, req.session.userID);
  if (!category) return res.status(404).json({ error: 'Category not found.' });

  const name = (req.body.categoryName || '').trim();
  if (!name) return res.status(400).json({ error: 'Category name is required.' });

  db.prepare('UPDATE Categories SET categoryName = ?, color = ? WHERE categoryID = ?')
    .run(name, req.body.color || category.color, category.categoryID);
  res.json(findCategory(category.categoryID, req.session.userID));
});

// DELETE /api/categories/:id
// The database automatically sets categoryID to NULL on this category's tasks and events.
router.delete('/:id', (req, res) => {
  const category = findCategory(req.params.id, req.session.userID);
  if (!category) return res.status(404).json({ error: 'Category not found.' });

  db.prepare('DELETE FROM Categories WHERE categoryID = ?').run(category.categoryID);
  res.json({ ok: true });
});

module.exports = { router, findCategory };
