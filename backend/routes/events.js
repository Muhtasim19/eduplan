// routes/events.js
// CRUD for events (classes, tests, games...).

const express = require('express');
const db = require('../database');
const { requireLogin } = require('./auth');
const { cleanCategoryID } = require('./tasks');
const { validateEvent } = require('../validation');

const router = express.Router();
router.use(requireLogin);

function findEvent(eventID, userID) {
  return db.prepare('SELECT * FROM Events WHERE eventID = ? AND userID = ?').get(eventID, userID);
}

// Turns what the form sent into the values we save.
// All-day events always store NULL for both times.
function eventValues(event, userID) {
  const allDay = event.allDay ? 1 : 0;
  return [
    cleanCategoryID(event.categoryID, userID),
    event.title.trim(),
    event.date,
    allDay ? null : event.startTime,
    allDay ? null : event.endTime,
    allDay,
    event.notes || '',
  ];
}

// GET /api/events
router.get('/', (req, res) => {
  const events = db.prepare('SELECT * FROM Events WHERE userID = ? ORDER BY date, startTime')
    .all(req.session.userID);
  res.json(events);
});

// POST /api/events  { title, date, allDay, startTime, endTime, notes, categoryID }
router.post('/', (req, res) => {
  const error = validateEvent(req.body);
  if (error) return res.status(400).json({ error });

  const result = db.prepare(`
    INSERT INTO Events (categoryID, title, date, startTime, endTime, allDay, notes, userID)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(...eventValues(req.body, req.session.userID), req.session.userID);
  res.json(findEvent(result.lastInsertRowid, req.session.userID));
});

// PUT /api/events/:id  -> edit an event
router.put('/:id', (req, res) => {
  const oldEvent = findEvent(req.params.id, req.session.userID);
  if (!oldEvent) return res.status(404).json({ error: 'Event not found.' });

  const error = validateEvent(req.body);
  if (error) return res.status(400).json({ error });

  db.prepare(`
    UPDATE Events SET categoryID = ?, title = ?, date = ?, startTime = ?, endTime = ?, allDay = ?, notes = ?
    WHERE eventID = ?
  `).run(...eventValues(req.body, req.session.userID), oldEvent.eventID);
  res.json(findEvent(oldEvent.eventID, req.session.userID));
});

// DELETE /api/events/:id
router.delete('/:id', (req, res) => {
  const event = findEvent(req.params.id, req.session.userID);
  if (!event) return res.status(404).json({ error: 'Event not found.' });

  db.prepare('DELETE FROM Events WHERE eventID = ?').run(event.eventID);
  res.json({ ok: true });
});

module.exports = { router };
