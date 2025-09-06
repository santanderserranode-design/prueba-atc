require('dotenv').config();
const express = require('express');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'MI_NOMBRE';

// DB
const db = new Database('data.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS applicants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    answers TEXT,
    score INTEGER,
    submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Guardar respuestas
app.post('/api/submit', (req, res) => {
  const { name, email, answers, score } = req.body;
  if (!name || !email) return res.status(400).json({ ok: false, error: "Datos incompletos" });
  db.prepare(`INSERT INTO applicants (name,email,answers,score) VALUES (?,?,?,?)`)
    .run(name, email, JSON.stringify(answers || {}), score || null);
  res.json({ ok: true, msg: "Respuestas guardadas" });
});

// Resultados (solo admin)
app.get('/api/results', (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token !== ADMIN_PASSWORD) return res.status(401).json({ ok: false, error: "No autorizado" });
  const rows = db.prepare(`SELECT * FROM applicants ORDER BY submitted_at DESC`).all();
  res.json({ ok: true, data: rows });
});

// Servir index.html
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public/index.html')));

app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));