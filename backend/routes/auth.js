// routes/auth.js
// Register, log in, log out, and the requireLogin check used by every other route.

const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../database');

const router = express.Router();

// Middleware: stops the request if nobody is logged in.
// This is how each user only ever sees their own data.
function requireLogin(req, res, next) {
  if (!req.session.userID) {
    return res.status(401).json({ error: 'Please log in first.' });
  }
  next();
}

// POST /api/register  { username, password }
router.post('/register', (req, res) => {
  const username = (req.body.username || '').trim();
  const password = req.body.password || '';

  if (!username || password.length < 6) {
    return res.status(400).json({ error: 'Enter a username and a password of at least 6 characters.' });
  }

  const existing = db.prepare('SELECT userID FROM Users WHERE username = ?').get(username);
  if (existing) return res.status(400).json({ error: 'That username is already taken.' });

  // Never store the real password, only a scrambled "hash" of it.
  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO Users (username, passwordHash) VALUES (?, ?)')
    .run(username, passwordHash);

  req.session.userID = Number(result.lastInsertRowid);
  res.json({ username });
});

// POST /api/login  { username, password }
router.post('/login', (req, res) => {
  const username = (req.body.username || '').trim();
  const password = req.body.password || '';

  const user = db.prepare('SELECT * FROM Users WHERE username = ?').get(username);

  // compareSync hashes the typed password and checks it against the saved hash.
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(400).json({ error: 'Wrong username or password.' });
  }

  req.session.userID = user.userID;
  res.json({ username: user.username });
});

// POST /api/logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

// GET /api/me  -> who is logged in right now (used when the page loads)
router.get('/me', requireLogin, (req, res) => {
  const user = db.prepare('SELECT username FROM Users WHERE userID = ?').get(req.session.userID);
  if (!user) return res.status(401).json({ error: 'Please log in first.' });
  res.json({ username: user.username });
});

module.exports = { router, requireLogin };
