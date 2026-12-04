import { loadTodos, saveTodos, exportTodos, parseImportedFile } from './storage.js';
import { getLocalToday, renderCategoryOptions, createTodoItem } from './ui.js';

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
const list = document.getElementById('todo-list');
const itemsLeft = document.getElementById('items-left');
const categoryFilter = document.getElementById('category-filter');
const sortSelect = document.getElementById('sort-by');
const importFile = document.getElementById('import-file');
const filterButtons = document.querySelectorAll('.filters button');

function setFormOpen(isOpen) {
  form.hidden = !isOpen;
  toggleFormBtn.setAttribute('aria-expanded', String(isOpen));
  toggleFormBtn.textContent = isOpen ? '−' : '+';
  toggleFormBtn.title = isOpen ? 'Hide new task form' : 'Add new task';
  if (isOpen) {
    categoryInput.value = currentCategory === 'all' ? '' : currentCategory;
    input.focus();
  }
}

function syncDatePlaceholder() {
  dateInput.parentElement.classList.toggle('has-value', Boolean(dateInput.value));
}

dateInput.addEventListener('change', syncDatePlaceholder);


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

  if (currentSort === 'dueDate') {
    visible.sort((a, b) => (a.dueDate && b.dueDate ? a.dueDate.localeCompare(b.dueDate) : a.dueDate ? -1 : b.dueDate ? 1 : 0));
  }

  list.replaceChildren(...visible.map(todo => createTodoItem(todo, todo.id === editingId)));
  if (editingId) list.querySelector('[name="text"]')?.focus();

  const scoped = currentCategory === 'all' ? todos : todos.filter(t => t.category === currentCategory);
  const activeCount = scoped.filter(t => !t.completed).length;
  itemsLeft.textContent = `${activeCount} item${activeCount === 1 ? '' : 's'} left`;
}

toggleFormBtn.addEventListener('click', () => setFormOpen(form.hidden));
closeFormBtn.addEventListener('click', () => setFormOpen(false));
form.addEventListener('keydown', e => { if (e.key === 'Escape') setFormOpen(false); });

form.addEventListener('submit', e => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  todos.push({
    id: crypto.randomUUID(),
    text,
    dueDate: dateInput.value || '',
    category: categoryInput.value.trim(),
    note: noteInput.value.trim(),
    completed: false
  });

  input.value = dateInput.value = noteInput.value = '';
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

  if (e.target.matches('input[type="checkbox"]')) {
    const todo = todos.find(t => t.id === id);
    if (todo) todo.completed = e.target.checked;
    commit();
  } else if (e.target.matches('.category-badge')) {
    currentCategory = categoryInput.value = e.target.textContent;
    render();
  } else if (e.target.matches('.edit-btn')) {
    editingId = id;
    render();
  } else if (e.target.matches('.cancel-edit')) {
    editingId = null;
    render();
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
  }
  editingId = null;
  commit();
});

list.addEventListener('keydown', e => {
  if (e.key === 'Escape' && editingId) { editingId = null; render(); }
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
