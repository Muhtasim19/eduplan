// validation.js
// The rules from the paper design. Each function returns an error message,
// or null if everything is fine.

// Today's date and the current time as text, like '2026-12-16' and '14:05'.
// Uses the computer's own clock and time zone.
function getNow() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return { today, time };
}

function isValidDate(text) {
  return typeof text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(text);
}

function isValidTime(text) {
  return typeof text === 'string' && /^\d{2}:\d{2}$/.test(text);
}

// Rule: a task deadline cannot be in the past.
// If there is no due time, only the date is compared.
function isDeadlineInPast(dueDate, dueTime) {
  const { today, time } = getNow();
  if (dueDate < today) return true;
  if (dueDate === today && dueTime && dueTime < time) return true;
  return false;
}

function validateTask(task) {
  if (!task.title || !task.title.trim()) return 'Title is required.';
  if (!isValidDate(task.dueDate)) return 'Due date is required.';
  if (task.dueTime && !isValidTime(task.dueTime)) return 'Due time is not valid.';
  return null;
}

function validateEvent(event) {
  if (!event.title || !event.title.trim()) return 'Title is required.';
  if (!isValidDate(event.date)) return 'Date is required.';

  // All-day events don't need times (they are saved as NULL).
  if (event.allDay) return null;

  // Timed events need both a start and an end, and the end must be after the start.
  if (!isValidTime(event.startTime) || !isValidTime(event.endTime)) {
    return 'A timed event needs a start time and an end time.';
  }
  if (event.endTime <= event.startTime) return 'End time must be after start time.';
  return null;
}

module.exports = { validateTask, validateEvent, isDeadlineInPast, getNow };
