# EduPlan

A school planner website to organize classes, homework deadlines and events.
Each person makes their own account and only sees their own tasks, events and categories.

## Features
- Create an account and log in (passwords are stored as hashes, never as plain text)
- One **+ Add Item** button: choose **Task** (something due) or **Event** (something that happens)
- Your own categories with colors (Math, Science, Soccer...)
- Monthly calendar showing tasks and events
- To-Do List of unfinished tasks, nearest due date first
- Due Soon: unfinished tasks due in the next 3 days
- Tick a task to mark it complete (it leaves the to-do list but stays on the calendar, crossed out)
- Click any item to edit or delete it (delete asks "Are you sure?" first)

## Built with
- **Frontend:** HTML, CSS, plain JavaScript (`frontend/`)
- **Backend:** Node.js + Express (`backend/`)
- **Database:** SQLite, built into Node.js (saved in `backend/eduplan.db`, created automatically)

## How to run it
You need **Node.js version 22.13 or newer** (check with `node -v`).

```
cd backend
npm install
npm start
```

Then open **http://localhost:5000** in your browser.

You will see a line saying `ExperimentalWarning: SQLite is an experimental feature`. That is normal and safe to ignore.

To stop the server, press `Ctrl + C` in the terminal.

See `WALKTHROUGH.md` for an explanation of every file and function.
