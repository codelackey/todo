import { loadTodos, saveTodos, exportTodos, parseImportedFile } from './storage.js';

let todos = loadTodos();
let currentFilter = 'all';
let currentCategory = 'all';
let currentSort = 'added';
let editingId = null;

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const dateInput = document.getElementById('todo-date');
const categoryInput = document.getElementById('todo-category');
const categorySuggestions = document.getElementById('category-suggestions');
const noteInput = document.getElementById('todo-note');
const list = document.getElementById('todo-list');
const itemsLeft = document.getElementById('items-left');
const categoryFilter = document.getElementById('category-filter');
const sortSelect = document.getElementById('sort-by');
const importFile = document.getElementById('import-file');
const filterButtons = document.querySelectorAll('.filters button');

function getLocalToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isLate(todo) {
  return !todo.completed && Boolean(todo.dueDate) && todo.dueDate < getLocalToday();
}

function formatDate(yyyyMmDd) {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function makeEl(tag, props = {}) {
  return Object.assign(document.createElement(tag), props);
}

function syncCategories() {
  const categories = [...new Set(todos.map(t => t.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));

  if (currentCategory !== 'all' && !categories.includes(currentCategory)) {
    currentCategory = 'all';
  }

  categoryFilter.replaceChildren(makeEl('option', { value: 'all', textContent: 'All categories' }));
  categorySuggestions.replaceChildren();

  categories.forEach(cat => {
    categoryFilter.appendChild(makeEl('option', { value: cat, textContent: cat }));
    categorySuggestions.appendChild(makeEl('option', { value: cat }));
  });

  categoryFilter.value = currentCategory;
}

function commit() {
  saveTodos(todos);
  render();
}

function createEditForm(todo) {
  const editForm = makeEl('form', { className: 'edit-form' });
  const row1 = makeEl('div', { className: 'form-row' });
  row1.append(
    makeEl('input', { type: 'text', name: 'text', value: todo.text, required: true }),
    makeEl('input', { type: 'date', name: 'dueDate', value: todo.dueDate || '' })
  );

  const row2 = makeEl('div', { className: 'form-row' });
  const catEdit = makeEl('input', {
    type: 'text', name: 'category', value: todo.category || '',
    placeholder: 'Category', autocomplete: 'off'
  });
  catEdit.setAttribute('list', 'category-suggestions');
  row2.append(
    catEdit,
    makeEl('input', {
      type: 'text', name: 'note', value: todo.note || '',
      placeholder: 'Optional note...', autocomplete: 'off'
    })
  );

  const actions = makeEl('div', { className: 'edit-actions' });
  actions.append(
    makeEl('button', { type: 'button', className: 'btn-secondary cancel-edit', textContent: 'Cancel' }),
    makeEl('button', { type: 'submit', className: 'btn-primary', textContent: 'Save' })
  );

  editForm.append(row1, row2, actions);
  return editForm;
}

function render() {
  syncCategories();
  list.replaceChildren();

  const visibleTodos = todos.filter(todo => {
    const matchesStatus =
      currentFilter === 'active' ? !todo.completed :
      currentFilter === 'completed' ? todo.completed : true;
    const matchesCategory =
      currentCategory === 'all' || todo.category === currentCategory;
    return matchesStatus && matchesCategory;
  });

  if (currentSort === 'dueDate') {
    visibleTodos.sort((a, b) => {
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });
  }

  visibleTodos.forEach(todo => {
    const late = isLate(todo);
    const li = makeEl('li', {
      className: `todo-item${todo.completed ? ' completed' : ''}${late ? ' late' : ''}`
    });
    li.dataset.id = todo.id;

    if (todo.id === editingId) {
      li.appendChild(createEditForm(todo));
      list.appendChild(li);
      li.querySelector('[name="text"]').focus();
      return;
    }

    const checkbox = makeEl('input', { type: 'checkbox', checked: todo.completed });
    const content = makeEl('div', { className: 'todo-content' });
    content.appendChild(makeEl('span', { className: 'todo-title', textContent: todo.text }));

    if (todo.category || todo.dueDate || todo.note) {
      const meta = makeEl('div', { className: 'todo-meta' });
      if (todo.category) {
        meta.appendChild(makeEl('button', {
          type: 'button', className: 'badge category-badge',
          textContent: todo.category, title: `Filter by ${todo.category}`
        }));
      }
      if (todo.dueDate) {
        meta.appendChild(makeEl('span', {
          className: 'badge due-badge',
          textContent: `${late ? 'Overdue: ' : 'Due: '}${formatDate(todo.dueDate)}`
        }));
      }
      if (todo.note) meta.appendChild(makeEl('span', { textContent: todo.note }));
      content.appendChild(meta);
    }

    const actions = makeEl('div', { className: 'item-actions' });
    const editBtn = makeEl('button', { type: 'button', className: 'icon-btn edit-btn', textContent: '✎' });
    editBtn.setAttribute('aria-label', 'Edit task');
    const delBtn = makeEl('button', { type: 'button', className: 'icon-btn delete-btn', textContent: '×' });
    delBtn.setAttribute('aria-label', 'Delete task');

    actions.append(editBtn, delBtn);
    li.append(checkbox, content, actions);
    list.appendChild(li);
  });

  const scoped = currentCategory === 'all' ? todos : todos.filter(t => t.category === currentCategory);
  const activeCount = scoped.filter(t => !t.completed).length;
  itemsLeft.textContent = `${activeCount} item${activeCount === 1 ? '' : 's'} left`;
}

// Event Listeners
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

  input.value = '';
  dateInput.value = '';
  noteInput.value = '';
  categoryInput.value = currentCategory === 'all' ? '' : currentCategory;
  editingId = null;
  commit();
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
    currentCategory = e.target.textContent;
    categoryInput.value = currentCategory;
    render();
  } else if (e.target.matches('.edit-btn')) {
    editingId = id;
    render();
  } else if (e.target.matches('.cancel-edit')) {
    editingId = null;
    render();
  } else if (e.target.matches('.delete-btn')) {
    if (editingId === id) editingId = null;
    todos = todos.filter(t => t.id !== id);
    commit();
  }
});

list.addEventListener('dblclick', e => {
  const li = e.target.closest('.todo-item');
  if (!li || editingId === li.dataset.id || e.target.matches('button, input')) return;
  editingId = li.dataset.id;
  render();
});

list.addEventListener('submit', e => {
  if (!e.target.matches('.edit-form')) return;
  e.preventDefault();
  const li = e.target.closest('.todo-item');
  const todo = todos.find(t => t.id === li.dataset.id);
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
  if (e.key === 'Escape' && editingId) {
    editingId = null;
    render();
  }
});

filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    editingId = null;
    render();
  });
});

categoryFilter.addEventListener('change', () => {
  currentCategory = categoryFilter.value;
  categoryInput.value = currentCategory === 'all' ? '' : currentCategory;
  editingId = null;
  render();
});

sortSelect.addEventListener('change', () => {
  currentSort = sortSelect.value;
  render();
});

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

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}
