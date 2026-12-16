// database.js
// Opens the SQLite database file and creates the four tables from the paper design
// (Users, Categories, Tasks, Events) if they don't exist yet.

const { DatabaseSync } = require('node:sqlite');
const path = require('path');

// The whole database lives in this one file next to the code.
const db = new DatabaseSync(path.join(__dirname, 'eduplan.db'));

// SQLite only checks foreign keys (and ON DELETE SET NULL) when this is turned on.
db.exec('PRAGMA foreign_keys = ON;');

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Users (
      userID       INTEGER PRIMARY KEY AUTOINCREMENT,
      username     TEXT NOT NULL UNIQUE,
      passwordHash TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Categories (
      categoryID   INTEGER PRIMARY KEY AUTOINCREMENT,
      userID       INTEGER NOT NULL REFERENCES Users(userID) ON DELETE CASCADE,
      categoryName TEXT NOT NULL,
      color        TEXT NOT NULL
    );

    -- categoryID is optional. If the category is deleted, it becomes NULL.
    CREATE TABLE IF NOT EXISTS Tasks (
      taskID      INTEGER PRIMARY KEY AUTOINCREMENT,
      userID      INTEGER NOT NULL REFERENCES Users(userID) ON DELETE CASCADE,
      categoryID  INTEGER REFERENCES Categories(categoryID) ON DELETE SET NULL,
      title       TEXT NOT NULL,
      dueDate     TEXT NOT NULL,          -- stored as 'YYYY-MM-DD'
      dueTime     TEXT,                   -- 'HH:MM' or NULL
      notes       TEXT,
      isCompleted INTEGER NOT NULL DEFAULT 0  -- 0 = false, 1 = true
    );

    CREATE TABLE IF NOT EXISTS Events (
      eventID    INTEGER PRIMARY KEY AUTOINCREMENT,
      userID     INTEGER NOT NULL REFERENCES Users(userID) ON DELETE CASCADE,
      categoryID INTEGER REFERENCES Categories(categoryID) ON DELETE SET NULL,
      title      TEXT NOT NULL,
      date       TEXT NOT NULL,           -- 'YYYY-MM-DD'
      startTime  TEXT,                    -- 'HH:MM' or NULL when all-day
      endTime    TEXT,                    -- 'HH:MM' or NULL when all-day
      allDay     INTEGER NOT NULL DEFAULT 0,
      notes      TEXT
    );
  `);
}

createTables();

module.exports = db;
