// app.js
// Everything the website does in the browser: logging in, drawing the calendar,
// the to-do list, Due Soon, categories, and the Add/Edit item form.

// ---------- STATE (the data the page is showing right now) ----------
let tasks = [];
let events = [];
let categories = [];
let shownMonth = new Date();   // which month the calendar is showing
let editingItem = null;        // null when adding, or { type, id } when editing

const DUE_SOON_DAYS = 3;       // "Due Soon" = due within this many days

// ---------- SMALL HELPERS ----------

// Shortcut for document.getElementById
function $(id) {
  return document.getElementById(id);
}

// Turns a Date into text like '2026-12-16' (the same format the database uses).
function toDateText(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Talks to the back end. Sends JSON, gets JSON back, and throws an error
// with the server's message if something went wrong.
async function callApi(method, url, body) {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

function getCategory(categoryID) {
  return categories.find((c) => c.categoryID === categoryID);
}

// Grey is used when an item has no category.
function getColor(categoryID) {
  const category = getCategory(categoryID);
  return category ? category.color : '#6b7280';
}

// ---------- LOGIN / REGISTER ----------

function showLoginScreen() {
  $('auth-screen').classList.remove('hidden');
  $('app-screen').classList.add('hidden');
}

async function showApp(username) {
  $('auth-screen').classList.add('hidden');
  $('app-screen').classList.remove('hidden');
  $('welcome-text').textContent = `Hi, ${username}!`;
  await loadAllData();
}

async function login(isNewAccount) {
  const username = $('auth-username').value;
  const password = $('auth-password').value;
  const url = isNewAccount ? '/api/register' : '/api/login';
  try {
    const user = await callApi('POST', url, { username, password });
    $('auth-error').textContent = '';
    $('auth-password').value = '';
    showApp(user.username);
  } catch (error) {
    $('auth-error').textContent = error.message;
  }
}

async function logout() {
  await callApi('POST', '/api/logout');
  showLoginScreen();
}

// ---------- LOADING DATA ----------

// Gets the user's tasks, events and categories from the server, then redraws everything.
async function loadAllData() {
  [tasks, events, categories] = await Promise.all([
    callApi('GET', '/api/tasks'),
    callApi('GET', '/api/events'),
    callApi('GET', '/api/categories'),
  ]);
  drawEverything();
}

function drawEverything() {
  drawCalendar();
  drawTodoList();
  drawDueSoon();
  drawCategories();
}

// ---------- CALENDAR ----------

function drawCalendar() {
  const grid = $('calendar-grid');
  grid.innerHTML = '';

  const year = shownMonth.getFullYear();
  const month = shownMonth.getMonth();
  $('month-title').textContent = shownMonth.toLocaleString('default', { month: 'long', year: 'numeric' });

  // Day names across the top
  for (const name of ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) {
    const header = document.createElement('div');
    header.className = 'calendar-day day-header';
    header.textContent = name;
    grid.appendChild(header);
  }

  // Start on the Sunday before (or on) the 1st, and always show 6 weeks.
  const firstOfMonth = new Date(year, month, 1);
  const day = new Date(year, month, 1 - firstOfMonth.getDay());
  const todayText = toDateText(new Date());

  for (let i = 0; i < 42; i++) {
    const dateText = toDateText(day);
    const cell = document.createElement('div');
    cell.className = 'calendar-day';
    if (day.getMonth() !== month) cell.classList.add('other-month');
    if (dateText === todayText) cell.classList.add('today');
    cell.textContent = day.getDate();

    // Events on this day
    for (const event of events.filter((e) => e.date === dateText)) {
      const time = event.allDay ? '' : `${event.startTime} `;
      cell.appendChild(makeBadge(time + event.title, event.categoryID, false, () => openEditForm('event', event)));
    }
    // Tasks due this day (completed ones stay, but crossed out)
    for (const task of tasks.filter((t) => t.dueDate === dateText)) {
      cell.appendChild(makeBadge('Due: ' + task.title, task.categoryID, task.isCompleted, () => openEditForm('task', task)));
    }

    grid.appendChild(cell);
    day.setDate(day.getDate() + 1);
  }
}

// A small colored label on the calendar. Clicking it opens the edit form.
function makeBadge(text, categoryID, isCompleted, onClick) {
  const badge = document.createElement('span');
  badge.className = 'badge' + (isCompleted ? ' completed' : '');
  badge.style.backgroundColor = getColor(categoryID);
  badge.textContent = text;
  badge.title = text;
  badge.addEventListener('click', onClick);
  return badge;
}

function changeMonth(amount) {
  shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + amount, 1);
  drawCalendar();
}

// ---------- TO-DO LIST AND DUE SOON ----------

// Only tasks that are NOT completed. They come from the server already sorted
// by nearest due date.
function getIncompleteTasks() {
  return tasks.filter((t) => !t.isCompleted);
}

function drawTodoList() {
  const list = $('todo-list');
  list.innerHTML = '';
  const incomplete = getIncompleteTasks();
  if (incomplete.length === 0) list.innerHTML = '<li class="hint">Nothing to do!</li>';
  for (const task of incomplete) list.appendChild(makeTaskRow(task));
}

function drawDueSoon() {
  const list = $('due-soon-list');
  list.innerHTML = '';

  const today = toDateText(new Date());
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() + DUE_SOON_DAYS);
  const cutoff = toDateText(cutoffDate);

  const dueSoon = getIncompleteTasks().filter((t) => t.dueDate >= today && t.dueDate <= cutoff);
  if (dueSoon.length === 0) list.innerHTML = '<li class="hint">Nothing due soon.</li>';
  for (const task of dueSoon) list.appendChild(makeTaskRow(task));
}

// One row in a task list: a checkbox, the title, and the due date.
function makeTaskRow(task) {
  const row = document.createElement('li');

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.addEventListener('change', () => markTaskComplete(task, checkbox.checked));

  const dot = document.createElement('span');
  dot.className = 'color-dot';
  dot.style.backgroundColor = getColor(task.categoryID);

  const title = document.createElement('span');
  title.className = 'item-link';
  title.textContent = task.title;
  title.addEventListener('click', () => openEditForm('task', task));

  const due = document.createElement('span');
  due.className = 'due-text';
  if (task.dueDate < toDateText(new Date())) due.classList.add('overdue');
  due.textContent = task.dueDate + (task.dueTime ? ' ' + task.dueTime : '');

  row.append(checkbox, dot, title, due);
  return row;
}

async function markTaskComplete(task, isCompleted) {
  await callApi('PATCH', `/api/tasks/${task.taskID}/complete`, { isCompleted });
  await loadAllData();
}

// ---------- CATEGORIES ----------

function drawCategories() {
  const list = $('category-list');
  list.innerHTML = '';
  for (const category of categories) {
    const row = document.createElement('li');

    const dot = document.createElement('span');
    dot.className = 'color-dot';
    dot.style.backgroundColor = category.color;

    const name = document.createElement('span');
    name.className = 'item-link';
    name.textContent = category.categoryName;

    const deleteButton = document.createElement('button');
    deleteButton.className = 'danger small-btn';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => deleteCategory(category));

    row.append(dot, name, deleteButton);
    list.appendChild(row);
  }

  // Also refresh the category drop-down in the Add Item form.
  const select = $('item-category');
  select.innerHTML = '<option value="">No category</option>';
  for (const category of categories) {
    const option = document.createElement('option');
    option.value = category.categoryID;
    option.textContent = category.categoryName;
    select.appendChild(option);
  }
}

async function addCategory(formEvent) {
  formEvent.preventDefault();
  try {
    await callApi('POST', '/api/categories', {
      categoryName: $('category-name').value,
      color: $('category-color').value,
    });
    $('category-name').value = '';
    await loadAllData();
  } catch (error) {
    alert(error.message);
  }
}

async function deleteCategory(category) {
  const sure = confirm(`Delete the category "${category.categoryName}"? Its tasks and events will be kept, just without a category.`);
  if (!sure) return;
  await callApi('DELETE', `/api/categories/${category.categoryID}`);
  await loadAllData();
}

// ---------- ADD / EDIT ITEM FORM ----------

function getChosenType() {
  return document.querySelector('input[name="itemType"]:checked').value;
}

// Shows the task fields or the event fields, depending on what is picked.
function updateFormFields() {
  const isTask = getChosenType() === 'task';
  $('task-fields').classList.toggle('hidden', !isTask);
  $('event-fields').classList.toggle('hidden', isTask);
  $('event-time-fields').classList.toggle('hidden', $('item-all-day').checked);
}

function openAddForm() {
  editingItem = null;
  $('item-form').reset();
  $('item-form-title').textContent = 'Add Item';
  $('type-picker').classList.remove('hidden');
  $('delete-item-btn').classList.add('hidden');
  $('item-error').textContent = '';
  updateFormFields();
  $('item-modal').classList.remove('hidden');
}

// Opens the same form, filled in with an existing task or event.
function openEditForm(type, item) {
  openAddForm();
  editingItem = { type, id: type === 'task' ? item.taskID : item.eventID };
  $('item-form-title').textContent = type === 'task' ? 'Edit Task' : 'Edit Event';
  $('type-picker').classList.add('hidden'); // can't change a task into an event
  $('delete-item-btn').classList.remove('hidden');
  document.querySelector(`input[name="itemType"][value="${type}"]`).checked = true;

  $('item-title').value = item.title;
  $('item-notes').value = item.notes || '';
  $('item-category').value = item.categoryID || '';

  if (type === 'task') {
    $('item-date').value = item.dueDate;
    $('item-due-time').value = item.dueTime || '';
  } else {
    $('item-date').value = item.date;
    $('item-all-day').checked = Boolean(item.allDay);
    $('item-start-time').value = item.startTime || '';
    $('item-end-time').value = item.endTime || '';
  }
  updateFormFields();
}

function closeForm() {
  $('item-modal').classList.add('hidden');
}

// Reads the form and returns the data in the shape the server expects.
function readForm() {
  const common = {
    title: $('item-title').value,
    notes: $('item-notes').value,
    categoryID: $('item-category').value || null,
  };
  if (getChosenType() === 'task') {
    return { ...common, dueDate: $('item-date').value, dueTime: $('item-due-time').value || null };
  }
  return {
    ...common,
    date: $('item-date').value,
    allDay: $('item-all-day').checked,
    startTime: $('item-start-time').value || null,
    endTime: $('item-end-time').value || null,
  };
}

async function saveItem(formEvent) {
  formEvent.preventDefault();
  const type = getChosenType();
  const url = type === 'task' ? '/api/tasks' : '/api/events';
  try {
    if (editingItem) {
      await callApi('PUT', `${url}/${editingItem.id}`, readForm());
    } else {
      await callApi('POST', url, readForm());
    }
    closeForm();
    await loadAllData();
  } catch (error) {
    // Shows the rule that was broken, e.g. "End time must be after start time."
    $('item-error').textContent = error.message;
  }
}

async function deleteItem() {
  const sure = confirm('Are you sure you want to delete this item? This cannot be undone.');
  if (!sure) return;
  const url = editingItem.type === 'task' ? '/api/tasks' : '/api/events';
  await callApi('DELETE', `${url}/${editingItem.id}`);
  closeForm();
  await loadAllData();
}

// ---------- START-UP: connect buttons to functions ----------

window.addEventListener('DOMContentLoaded', async () => {
  $('auth-form').addEventListener('submit', (e) => { e.preventDefault(); login(false); });
  $('register-btn').addEventListener('click', () => login(true));
  $('logout-btn').addEventListener('click', logout);

  $('add-item-btn').addEventListener('click', openAddForm);
  $('cancel-item-btn').addEventListener('click', closeForm);
  $('delete-item-btn').addEventListener('click', deleteItem);
  $('item-form').addEventListener('submit', saveItem);
  $('item-all-day').addEventListener('change', updateFormFields);
  for (const radio of document.querySelectorAll('input[name="itemType"]')) {
    radio.addEventListener('change', updateFormFields);
  }

  $('category-form').addEventListener('submit', addCategory);
  $('prev-month-btn').addEventListener('click', () => changeMonth(-1));
  $('next-month-btn').addEventListener('click', () => changeMonth(1));

  // If already logged in (the session cookie is still there), go straight to the app.
  try {
    const user = await callApi('GET', '/api/me');
    showApp(user.username);
  } catch {
    showLoginScreen();
  }
});
