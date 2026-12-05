const STORAGE_KEY = 'vanilla_todos_v1';

export function loadTodos() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

export function saveTodos(todos) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

export function exportTodos(todos, dateStamp) {
  const blob = new Blob([JSON.stringify(todos, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `todos-${dateStamp}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function parseImportedFile(file) {
  const parsed = JSON.parse(await file.text());
  if (!Array.isArray(parsed)) throw new Error('Invalid format');

  return parsed
    .filter(item => item && typeof item.text === 'string' && item.text.trim())
    .map(item => ({
      id: typeof item.id === 'string' ? item.id : crypto.randomUUID(),
      text: item.text.trim(),
      dueDate: typeof item.dueDate === 'string' ? item.dueDate : '',
      category: typeof item.category === 'string' ? item.category.trim() : '',
      note: typeof item.note === 'string' ? item.note.trim() : '',
      completed: Boolean(item.completed),
      subtasks: Array.isArray(item.subtasks)
        ? item.subtasks
            .filter(sub => sub && typeof sub.text === 'string' && sub.text.trim())
            .map(sub => ({
              id: typeof sub.id === 'string' ? sub.id : crypto.randomUUID(),
              text: sub.text.trim(),
              completed: Boolean(sub.completed)
            }))
        : []
    }));
}
