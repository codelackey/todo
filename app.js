const STORAGE_KEY = 'vanilla_todos_v1';

// State
let todos = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentFilter = 'all';
let currentCategory = 'all';
let currentSort = 'added';

// DOM Elements
const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const dateInput = document.getElementById('todo-date');
const categoryInput = document.getElementById('todo-category');
const categorySuggestions = document.getElementById('category-suggestions');
const noteInput = document.getElementById('todo-note');
const list = document.getElementById('todo-list');
const itemsLeft = document.getElementById('items-left');
const filterButtons = document.querySelectorAll('.filters button');
const categoryFilter = document.getElementById('category-filter');
const sortSelect = document.getElementById('sort-by');
const clearCompletedBtn = document.getElementById('clear-completed');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFile = document.getElementById('import-file');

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

// Keep category dropdown and autocomplete datalist synced with current tasks
function syncCategories() {
  const categories = [...new Set(todos.map(t => t.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));

  if (currentCategory !== 'all' && !categories.includes(currentCategory)) {
    currentCategory = 'all';
  }

  categoryFilter.innerHTML = '<option value="all">All categories</option>';
  categorySuggestions.innerHTML = '';

  categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    categoryFilter.appendChild(opt);

    const suggestion = document.createElement('option');
    suggestion.value = cat;
    categorySuggestions.appendChild(suggestion);
  });

  categoryFilter.value = currentCategory;
}

// Save & Render
function commit() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  render();
}

function render() {
  syncCategories();
  list.innerHTML = '';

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
    const li = document.createElement('li');
    li.className = `todo-item${todo.completed ? ' completed' : ''}${late ? ' late' : ''}`;
    li.dataset.id = todo.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;

    const content = document.createElement('div');
    content.className = 'todo-content';

    const title = document.createElement('span');
    title.className = 'todo-title';
    title.textContent = todo.text;
    content.appendChild(title);

    if (todo.category || todo.dueDate || todo.note) {
      const meta = document.createElement('div');
      meta.className = 'todo-meta';

      if (todo.category) {
        const catBadge = document.createElement('button');
        catBadge.type = 'button';
        catBadge.className = 'badge category-badge';
        catBadge.textContent = todo.category;
        catBadge.title = `Filter by ${todo.category}`;
        meta.appendChild(catBadge);
      }

      if (todo.dueDate) {
        const dueBadge = document.createElement('span');
        dueBadge.className = 'badge due-badge';
        dueBadge.textContent = `${late ? 'Overdue: ' : 'Due: '}${formatDate(todo.dueDate)}`;
        meta.appendChild(dueBadge);
      }

      if (todo.note) {
        const noteSpan = document.createElement('span');
        noteSpan.textContent = todo.note;
        meta.appendChild(noteSpan);
      }

      content.appendChild(meta);
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = '×';
    deleteBtn.setAttribute('aria-label', 'Delete task');

    li.append(checkbox, content, deleteBtn);
    list.appendChild(li);
  });

  const scopedTodos = currentCategory === 'all'
    ? todos
    : todos.filter(t => t.category === currentCategory);
  const activeCount = scopedTodos.filter(t => !t.completed).length;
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
  }

  if (e.target.matches('.category-badge')) {
    currentCategory = e.target.textContent;
    categoryInput.value = currentCategory;
    render();
  }

  if (e.target.matches('.delete-btn')) {
    todos = todos.filter(t => t.id !== id);
    commit();
  }
});

filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

categoryFilter.addEventListener('change', () => {
  currentCategory = categoryFilter.value;
  categoryInput.value = currentCategory === 'all' ? '' : currentCategory;
  render();
});

sortSelect.addEventListener('change', () => {
  currentSort = sortSelect.value;
  render();
});

clearCompletedBtn.addEventListener('click', () => {
  todos = todos.filter(t => {
    if (!t.completed) return true;
    return currentCategory !== 'all' && t.category !== currentCategory;
  });
  commit();
});

// Export JSON Backup
exportBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(todos, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `todos-${getLocalToday()}.json`;
  link.click();
  URL.revokeObjectURL(url);
});

// Import JSON Backup
importBtn.addEventListener('click', () => importFile.click());

importFile.addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;

  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed)) throw new Error('Invalid format');

    todos = parsed
      .filter(item => item && typeof item.text === 'string' && item.text.trim())
      .map(item => ({
        id: typeof item.id === 'string' ? item.id : crypto.randomUUID(),
        text: item.text.trim(),
        dueDate: typeof item.dueDate === 'string' ? item.dueDate : '',
        category: typeof item.category === 'string' ? item.category.trim() : '',
        note: typeof item.note === 'string' ? item.note.trim() : '',
        completed: Boolean(item.completed)
      }));

    commit();
  } catch {
    alert('Could not import file. Please select a valid todo JSON backup.');
  } finally {
    importFile.value = '';
  }
});

// Initial render
render();

// Register Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}
