export function getLocalToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isLate(todo) {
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

function makeEl(tag, props = {}, attrs = {}) {
  const el = Object.assign(document.createElement(tag), props);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

export function renderCategoryOptions(categories, currentCategory, filterEl, datalistEl, chipsEl) {
  filterEl.replaceChildren(makeEl('option', { value: 'all', textContent: 'All categories' }));
  datalistEl.replaceChildren();
  chipsEl.replaceChildren();

  categories.forEach(cat => {
    filterEl.appendChild(makeEl('option', { value: cat, textContent: cat }));
    datalistEl.appendChild(makeEl('option', { value: cat }));
    chipsEl.appendChild(makeEl('button', {
      type: 'button',
      className: 'badge category-badge quick-chip',
      textContent: cat,
      title: `Use category "${cat}"`
    }, {
      'aria-label': `Use category ${cat}`
    }));
  });
  filterEl.value = currentCategory;
}

function createEditForm(todo) {
  const form = makeEl('form', { className: 'edit-form' }, { 'aria-label': `Edit task: ${todo.text}` });
  const row1 = makeEl('div', { className: 'form-row' });
  row1.append(
    makeEl('input', { type: 'text', name: 'text', value: todo.text, required: true, title: 'Edit task description' }, { 'aria-label': 'Task description' }),
    makeEl('input', { type: 'date', name: 'dueDate', value: todo.dueDate || '', title: 'Edit target due date' }, { 'aria-label': 'Target due date' })
  );

  const row2 = makeEl('div', { className: 'form-row' });
  row2.append(
    makeEl('input', { type: 'text', name: 'category', value: todo.category || '', placeholder: 'Category', autocomplete: 'off', title: 'Edit task category' }, { list: 'category-suggestions', 'aria-label': 'Task category' }),
    makeEl('input', { type: 'text', name: 'note', value: todo.note || '', placeholder: 'Optional note...', autocomplete: 'off', title: 'Edit task note' }, { 'aria-label': 'Task note' })
  );

  const actions = makeEl('div', { className: 'edit-actions' });
  const delBtn = makeEl('button', { type: 'button', className: 'btn-danger delete-btn', textContent: 'Delete', title: 'Delete this task' }, { 'aria-label': `Delete task: ${todo.text}` });
  const rightBtns = makeEl('div', { className: 'edit-right-actions' });
  rightBtns.append(
    makeEl('button', { type: 'button', className: 'btn-secondary cancel-edit', textContent: 'Cancel', title: 'Discard changes (Esc)' }),
    makeEl('button', { type: 'submit', className: 'btn-primary', textContent: 'Save', title: 'Save changes (Enter)' })
  );

  actions.append(delBtn, rightBtns);
  form.append(row1, row2, actions);
  return form;
}

export function createTodoItem(todo, isEditing) {
  const late = isLate(todo);
  const li = makeEl('li', {
    className: `todo-item${todo.completed ? ' completed' : ''}${late ? ' late' : ''}`
  });
  li.dataset.id = todo.id;

  if (isEditing) {
    li.appendChild(createEditForm(todo));
    return li;
  }

  const checkbox = makeEl('input', {
    type: 'checkbox',
    checked: todo.completed,
    title: todo.completed ? 'Mark task as active' : 'Mark task as completed'
  }, { 'aria-label': `Mark "${todo.text}" as ${todo.completed ? 'active' : 'completed'}` });

  const content = makeEl('div', { className: 'todo-content' });
  content.appendChild(makeEl('span', { className: 'todo-title', textContent: todo.text, title: 'Double-click to edit task' }));

  if (todo.category || todo.dueDate || todo.note) {
    const meta = makeEl('div', { className: 'todo-meta' });
    if (todo.category) {
      meta.appendChild(makeEl('button', {
        type: 'button', className: 'badge category-badge',
        textContent: todo.category, title: `Filter list by "${todo.category}"`
      }, { 'aria-label': `Filter list by category ${todo.category}` }));
    }
    if (todo.dueDate) {
      const formatted = formatDate(todo.dueDate);
      meta.appendChild(makeEl('span', {
        className: 'badge due-badge',
        textContent: `${late ? 'Overdue: ' : 'Due: '}${formatted}`,
        title: late ? `Task is overdue (was due ${formatted})` : `Target due date: ${formatted}`
      }));
    }
    if (todo.note) meta.appendChild(makeEl('span', { textContent: todo.note, title: 'Task note' }));
    content.appendChild(meta);
  }

  const editBtn = makeEl('button', {
    type: 'button',
    className: 'icon-btn edit-btn',
    textContent: '✎',
    title: 'Edit or remove task'
  }, {
    'aria-label': `Edit or remove task: ${todo.text}`
  });
  li.append(checkbox, content, editBtn);
  return li;
}
