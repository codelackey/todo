import { loadTodos, saveTodos, exportTodos, parseImportedFile } from './storage.js';
import { getLocalToday, renderCategoryOptions, createTodoItem, createEditSubtaskRow } from './ui.js';

let todos = loadTodos();
let currentFilter = 'all';
let currentCategory = 'all';
let currentSort = 'added';
let editingId = null;

const form = document.getElementById('todo-form');
const toggleFormBtn = document.getElementById('toggle-form-btn');
const closeFormBtn = document.getElementById('close-form-btn');
const input = document.getElementById('todo-input');
const dateInput = document.getElementById('todo-date');
const categoryInput = document.getElementById('todo-category');
const categorySuggestions = document.getElementById('category-suggestions');
const categoryChips = document.getElementById('category-chips');
const noteInput = document.getElementById('todo-note');
const newSubList = document.getElementById('new-subtask-list');
const newSubInput = document.getElementById('new-subtask-input');
const addNewSubBtn = document.getElementById('add-new-sub-btn');
const list = document.getElementById('todo-list');
const itemsLeft = document.getElementById('items-left');
const categoryFilter = document.getElementById('category-filter');
const sortSelect = document.getElementById('sort-by');
const importFile = document.getElementById('import-file');
const filterButtons = document.querySelectorAll('.filters button');

function hasUnsavedNewTask() {
  return Boolean(
    input.value.trim() ||
    noteInput.value.trim() ||
    newSubInput.value.trim() ||
    newSubList.children.length > 0
  );
}

function setFormOpen(isOpen) {
  if (!isOpen && !form.hidden && hasUnsavedNewTask()) {
    if (!confirm('Discard unsaved task?')) return;
    input.value = dateInput.value = noteInput.value = newSubInput.value = '';
    newSubList.replaceChildren();
    syncDatePlaceholder();
  }

  form.hidden = !isOpen;
  toggleFormBtn.setAttribute('aria-expanded', String(isOpen));
  toggleFormBtn.textContent = isOpen ? '−' : '+';
  toggleFormBtn.title = isOpen ? 'Hide new task form' : 'Add new task';
  if (isOpen) {
    categoryInput.value = currentCategory === 'all' ? '' : currentCategory;
    input.focus();
  }
}

function hasUnsavedEdit(editForm, todo) {
  if (!editForm || !todo) return false;
  const textChanged = editForm.querySelector('[name="text"]').value.trim() !== todo.text;
  const dateChanged = (editForm.querySelector('[name="dueDate"]').value || '') !== (todo.dueDate || '');
  const catChanged = editForm.querySelector('[name="category"]').value.trim() !== (todo.category || '');
  const noteChanged = editForm.querySelector('[name="note"]').value.trim() !== (todo.note || '');
  const pendingSub = Boolean(editForm.querySelector('[name="newSubtask"]').value.trim());

  const origSubs = todo.subtasks || [];
  const rows = [...editForm.querySelectorAll('.edit-subtask-row')];
  const subsChanged = rows.length !== origSubs.length || rows.some((row, i) => (
    row.dataset.subId !== origSubs[i].id ||
    row.querySelector('[name="subtaskText"]').value.trim() !== origSubs[i].text
  ));

  return textChanged || dateChanged || catChanged || noteChanged || pendingSub || subsChanged;
}

function tryCancelEdit() {
  const editForm = list.querySelector('.edit-form');
  const todo = todos.find(t => t.id === editingId);
  if (hasUnsavedEdit(editForm, todo) && !confirm('Discard unsaved changes?')) return;
  editingId = null;
  render();
}

function syncDatePlaceholder() {
  dateInput.parentElement.classList.toggle('has-value', Boolean(dateInput.value));
}

function commit() {
  saveTodos(todos);
  render();
}

function render() {
  const categories = [...new Set(todos.map(t => t.category).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  if (currentCategory !== 'all' && !categories.includes(currentCategory)) currentCategory = 'all';
  renderCategoryOptions(categories, currentCategory, categoryFilter, categorySuggestions, categoryChips);

  const visible = todos.filter(t => {
    const okStatus = currentFilter === 'active' ? !t.completed : currentFilter === 'completed' ? t.completed : true;
    const okCat = currentCategory === 'all' || t.category === currentCategory;
    return okStatus && okCat;
  });

  if (currentSort === 'newest') {
    visible.reverse();
  } else if (currentSort === 'dueDate') {
    visible.sort((a, b) => (a.dueDate && b.dueDate ? a.dueDate.localeCompare(b.dueDate) : a.dueDate ? -1 : b.dueDate ? 1 : 0));
  }

  list.replaceChildren(...visible.map(todo => createTodoItem(todo, todo.id === editingId)));
  if (editingId) list.querySelector('[name="text"]')?.focus();

  const scoped = currentCategory === 'all' ? todos : todos.filter(t => t.category === currentCategory);
  const activeCount = scoped.filter(t => !t.completed).length;
  itemsLeft.textContent = `${activeCount} item${activeCount === 1 ? '' : 's'} left`;
}

function appendNewSubtaskRow() {
  const text = newSubInput.value.trim();
  if (!text) return;
  newSubList.appendChild(createEditSubtaskRow(crypto.randomUUID(), text));
  newSubInput.value = '';
  newSubInput.focus();
}

toggleFormBtn.addEventListener('click', () => setFormOpen(form.hidden));
closeFormBtn.addEventListener('click', () => setFormOpen(false));
dateInput.addEventListener('change', syncDatePlaceholder);
form.addEventListener('keydown', e => { if (e.key === 'Escape') setFormOpen(false); });
addNewSubBtn.addEventListener('click', appendNewSubtaskRow);
newSubInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    appendNewSubtaskRow();
  }
});
newSubList.addEventListener('click', e => {
  if (e.target.matches('.remove-sub-btn')) e.target.closest('.edit-subtask-row')?.remove();
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  const subtasks = [...newSubList.querySelectorAll('.edit-subtask-row')].map(row => ({
    id: row.dataset.subId,
    text: row.querySelector('[name="subtaskText"]').value.trim(),
    completed: false
  })).filter(s => s.text);

  const pendingSub = newSubInput.value.trim();
  if (pendingSub) subtasks.push({ id: crypto.randomUUID(), text: pendingSub, completed: false });

  todos.push({
    id: crypto.randomUUID(),
    text,
    dueDate: dateInput.value || '',
    category: categoryInput.value.trim(),
    note: noteInput.value.trim(),
    completed: false,
    subtasks
  });

  input.value = dateInput.value = noteInput.value = newSubInput.value = '';
  newSubList.replaceChildren();
  syncDatePlaceholder();
  categoryInput.value = currentCategory === 'all' ? '' : currentCategory;
  editingId = null;
  commit();
  input.focus();
});

categoryChips.addEventListener('click', e => {
  if (e.target.matches('.quick-chip')) categoryInput.value = e.target.textContent;
});

list.addEventListener('click', e => {
  const li = e.target.closest('.todo-item');
  if (!li) return;
  const id = li.dataset.id;

  if (e.target.matches('.task-checkbox')) {
    const todo = todos.find(t => t.id === id);
    if (todo) todo.completed = e.target.checked;
    commit();
  } else if (e.target.matches('.subtask-checkbox')) {
    const todo = todos.find(t => t.id === id);
    const sub = todo?.subtasks?.find(s => s.id === e.target.closest('.subtask-item').dataset.subId);
    if (sub) {
      sub.completed = e.target.checked;
      if (todo.subtasks.length > 0) {
        todo.completed = todo.subtasks.every(s => s.completed);
      }
    }
    commit();
  } else if (e.target.matches('.category-badge')) {
    currentCategory = categoryInput.value = e.target.textContent;
    render();
  } else if (e.target.matches('.edit-btn')) {
    editingId = id;
    render();
  } else if (e.target.matches('.cancel-edit')) {
    tryCancelEdit();
  } else if (e.target.matches('.add-sub-btn')) {
    const editForm = li.querySelector('.edit-form');
    const subInput = editForm.querySelector('[name="newSubtask"]');
    const text = subInput.value.trim();
    if (!text) return;
    editForm.querySelector('.edit-subtask-list').appendChild(createEditSubtaskRow(crypto.randomUUID(), text));
    subInput.value = '';
    subInput.focus();
  } else if (e.target.matches('.remove-sub-btn')) {
    e.target.closest('.edit-subtask-row')?.remove();
  } else if (e.target.matches('.delete-btn')) {
    const todo = todos.find(t => t.id === id);
    if (!todo || !confirm(`Delete "${todo.text}"?`)) return;
    if (editingId === id) editingId = null;
    todos = todos.filter(t => t.id !== id);
    commit();
  }
});

list.addEventListener('dblclick', e => {
  const li = e.target.closest('.todo-item');
  if (li && editingId !== li.dataset.id && !e.target.matches('button, input')) {
    editingId = li.dataset.id;
    render();
  }
});

list.addEventListener('keydown', e => {
  if (e.key === 'Escape' && editingId) {
    tryCancelEdit();
  } else if (e.key === 'Enter' && e.target.matches('[name="newSubtask"]')) {
    e.preventDefault();
    e.target.closest('.add-sub-row').querySelector('.add-sub-btn').click();
  }
});

list.addEventListener('submit', e => {
  if (!e.target.matches('.edit-form')) return;
  e.preventDefault();
  const todo = todos.find(t => t.id === e.target.closest('.todo-item').dataset.id);
  const newText = e.target.querySelector('[name="text"]').value.trim();

  if (todo && newText) {
    todo.text = newText;
    todo.dueDate = e.target.querySelector('[name="dueDate"]').value || '';
    todo.category = e.target.querySelector('[name="category"]').value.trim();
    todo.note = e.target.querySelector('[name="note"]').value.trim();

    const prevMap = new Map((todo.subtasks || []).map(s => [s.id, s.completed]));
    const updatedSubs = [...e.target.querySelectorAll('.edit-subtask-row')].map(row => ({
      id: row.dataset.subId,
      text: row.querySelector('[name="subtaskText"]').value.trim(),
      completed: Boolean(prevMap.get(row.dataset.subId))
    })).filter(s => s.text);

    const pendingNew = e.target.querySelector('[name="newSubtask"]').value.trim();
    if (pendingNew) updatedSubs.push({ id: crypto.randomUUID(), text: pendingNew, completed: false });
    todo.subtasks = updatedSubs;
    if (todo.subtasks.length > 0) {
      todo.completed = todo.subtasks.every(s => s.completed);
    }
  }
  editingId = null;
  commit();
});

filterButtons.forEach(btn => btn.addEventListener('click', () => {
  filterButtons.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
  btn.classList.add('active');
  btn.setAttribute('aria-pressed', 'true');
  currentFilter = btn.dataset.filter;
  editingId = null;
  render();
}));

categoryFilter.addEventListener('change', () => {
  currentCategory = categoryFilter.value;
  categoryInput.value = currentCategory === 'all' ? '' : currentCategory;
  editingId = null;
  render();
});

sortSelect.addEventListener('change', () => { currentSort = sortSelect.value; render(); });

document.getElementById('clear-completed').addEventListener('click', () => {
  todos = todos.filter(t => !t.completed || (currentCategory !== 'all' && t.category !== currentCategory));
  commit();
});

document.getElementById('export-btn').addEventListener('click', () => exportTodos(todos, getLocalToday()));
document.getElementById('import-btn').addEventListener('click', () => importFile.click());

importFile.addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    todos = await parseImportedFile(file);
    editingId = null;
    commit();
  } catch {
    alert('Could not import file. Please select a valid todo JSON backup.');
  } finally {
    importFile.value = '';
  }
});

render();
if (todos.length === 0) setFormOpen(true);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
