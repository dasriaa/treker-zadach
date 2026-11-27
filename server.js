const express = require('express');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// База данных — обычный файл todo.db
const db = new DatabaseSync('todo.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    completed INTEGER DEFAULT 0
  )
`);

// Список задач
app.get('/api/tasks', (req, res) => {
  const tasks = db.prepare('SELECT id, title, completed FROM tasks ORDER BY id').all();
  res.json(tasks);
});

// Добавить задачу
app.post('/api/tasks', (req, res) => {
  const { title } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Нужен непустой заголовок' });
  }
  const info = db.prepare('INSERT INTO tasks (title) VALUES (?)').run(title.trim());
  res.status(201).json({ id: info.lastInsertRowid, title: title.trim(), completed: 0 });
});

// Отметить выполненной / вернуть обратно
app.patch('/api/tasks/:id', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Задача не найдена' });
  db.prepare('UPDATE tasks SET completed = ? WHERE id = ?').run(task.completed ? 0 : 1, task.id);
  res.json({ ...task, completed: task.completed ? 0 : 1 });
});

// Удалить задачу
app.delete('/api/tasks/:id', (req, res) => {
  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => console.log(`Сервер запущен: http://localhost:${PORT}`));
