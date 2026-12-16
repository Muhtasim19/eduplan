// routes/tasks.js
// CRUD for tasks (homework, assignments...), plus marking a task complete.

const express = require('express');
const db = require('../database');
const { requireLogin } = require('./auth');
const { findCategory } = require('./categories');
const { validateTask, isDeadlineInPast } = require('../validation');

const router = express.Router();
router.use(requireLogin);

function findTask(taskID, userID) {
  return db.prepare('SELECT * FROM Tasks WHERE taskID = ? AND userID = ?').get(taskID, userID);
}

// Makes sure the chosen category (if any) belongs to this user. Returns the ID or null.
function cleanCategoryID(categoryID, userID) {
  if (!categoryID) return null;
  return findCategory(categoryID, userID) ? Number(categoryID) : null;
}

// GET /api/tasks  -> all tasks, nearest due date first
router.get('/', (req, res) => {
  const tasks = db.prepare(`
    SELECT * FROM Tasks WHERE userID = ?
    ORDER BY dueDate, dueTime IS NULL, dueTime
  `).all(req.session.userID);
  res.json(tasks);
});

// POST /api/tasks  { title, dueDate, dueTime, notes, categoryID }
router.post('/', (req, res) => {
  const task = req.body;
  const error = validateTask(task);
  if (error) return res.status(400).json({ error });
  if (isDeadlineInPast(task.dueDate, task.dueTime)) {
    return res.status(400).json({ error: 'The deadline cannot be in the past.' });
  }

  const result = db.prepare(`
    INSERT INTO Tasks (userID, categoryID, title, dueDate, dueTime, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    req.session.userID,
    cleanCategoryID(task.categoryID, req.session.userID),
    task.title.trim(),
    task.dueDate,
    task.dueTime || null,
    task.notes || ''
  );
  res.json(findTask(result.lastInsertRowid, req.session.userID));
});

// PUT /api/tasks/:id  -> edit a task
router.put('/:id', (req, res) => {
  const oldTask = findTask(req.params.id, req.session.userID);
  if (!oldTask) return res.status(404).json({ error: 'Task not found.' });

  const task = req.body;
  const error = validateTask(task);
  if (error) return res.status(400).json({ error });

  // Only check "not in the past" if the deadline was changed,
  // so you can still fix the notes on an overdue task.
  const deadlineChanged = task.dueDate !== oldTask.dueDate || (task.dueTime || null) !== oldTask.dueTime;
  if (deadlineChanged && isDeadlineInPast(task.dueDate, task.dueTime)) {
    return res.status(400).json({ error: 'The deadline cannot be in the past.' });
  }

  db.prepare(`
    UPDATE Tasks SET categoryID = ?, title = ?, dueDate = ?, dueTime = ?, notes = ?
    WHERE taskID = ?
  `).run(
    cleanCategoryID(task.categoryID, req.session.userID),
    task.title.trim(),
    task.dueDate,
    task.dueTime || null,
    task.notes || '',
    oldTask.taskID
  );
  res.json(findTask(oldTask.taskID, req.session.userID));
});

// PATCH /api/tasks/:id/complete  { isCompleted: true/false }
router.patch('/:id/complete', (req, res) => {
  const task = findTask(req.params.id, req.session.userID);
  if (!task) return res.status(404).json({ error: 'Task not found.' });

  db.prepare('UPDATE Tasks SET isCompleted = ? WHERE taskID = ?')
    .run(req.body.isCompleted ? 1 : 0, task.taskID);
  res.json(findTask(task.taskID, req.session.userID));
});

// DELETE /api/tasks/:id
router.delete('/:id', (req, res) => {
  const task = findTask(req.params.id, req.session.userID);
  if (!task) return res.status(404).json({ error: 'Task not found.' });

  db.prepare('DELETE FROM Tasks WHERE taskID = ?').run(task.taskID);
  res.json({ ok: true });
});

module.exports = { router, cleanCategoryID };
