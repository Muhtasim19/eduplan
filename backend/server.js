// server.js
// The starting point of the back end. Run it with: npm start
// It serves the website (the frontend folder) and the API (/api/...).

const express = require('express');
const session = require('express-session');
const path = require('path');

const auth = require('./routes/auth');
const categories = require('./routes/categories');
const tasks = require('./routes/tasks');
const events = require('./routes/events');

const app = express();
const PORT = process.env.PORT || 5000;

// Lets the server read JSON sent by the frontend.
app.use(express.json());

// Sessions remember who is logged in, using a cookie in the browser.
app.use(session({
  secret: process.env.SESSION_SECRET || 'eduplan-dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' },
}));

// API routes
app.use('/api', auth.router);
app.use('/api/categories', categories.router);
app.use('/api/tasks', tasks.router);
app.use('/api/events', events.router);

// The website itself (index.html, style.css, app.js)
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.listen(PORT, () => {
  console.log(`EduPlan is running. Open http://localhost:${PORT} in your browser.`);
});
