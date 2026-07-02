const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));


app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.url);
  next();
});


app.get('/api/ping', (req, res) => res.json({ ok: true }));


const db = new sqlite3.Database(path.join(__dirname, 'attendance.db'));

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL,
    FOREIGN KEY(student_id) REFERENCES students(id)
  )`);
});


app.get('/api/students', (req, res) => {
  db.all('SELECT * FROM students ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/students', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Name is required' });
  db.run('INSERT INTO students (name) VALUES (?)', [name.trim()], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, name: name.trim() });
  });
});

// Mark attendance
app.post('/api/attendance', (req, res) => {
  const { student_id, date, status } = req.body;
  if (!student_id || !status) return res.status(400).json({ error: 'student_id and status are required' });
  const day = date || new Date().toISOString().slice(0, 10);

  // Upsert: remove existing and insert new to keep simple
  
  db.serialize(() => {
    db.run('DELETE FROM attendance WHERE student_id = ? AND date = ?', [student_id, day], (dErr) => {
      if (dErr) return res.status(500).json({ error: dErr.message });
      db.run('INSERT INTO attendance (student_id, date, status) VALUES (?,?,?)', [student_id, day, status], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, student_id, date: day, status });
      });
    });
  });
});

// Get attendance for a date
app.get('/api/attendance', (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const sql = `SELECT a.*, s.name FROM attendance a JOIN students s ON a.student_id = s.id WHERE a.date = ? ORDER BY s.name`;
  db.all(sql, [date], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Export attendance as CSV (for a date or all if no date provided)
app.get('/api/attendance/export', (req, res) => {
  const date = req.query.date;
  const sql = date
    ? `SELECT a.date, a.status, s.name FROM attendance a JOIN students s ON a.student_id = s.id WHERE a.date = ? ORDER BY s.name`
    : `SELECT a.date, a.status, s.name FROM attendance a JOIN students s ON a.student_id = s.id ORDER BY a.date DESC, s.name`;
  const params = date ? [date] : [];

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });

    // Build CSV
    const escape = (v) => `"${('' + (v || '')).replace(/"/g, '""')}"`;
    const header = ['Name', 'Date', 'Status'];
    const lines = [header.join(',')];
    rows.forEach((r) => {
      lines.push([escape(r.name), escape(r.date), escape(r.status)].join(','));
    });
    const csv = lines.join('\r\n');
    const filename = `attendance-${date || 'all'}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  });
});

// Get attendance history for a student
app.get('/api/attendance/student/:id', (req, res) => {
  const id = req.params.id;
  const sql = `SELECT a.* FROM attendance a WHERE a.student_id = ? ORDER BY a.date DESC`;
  db.all(sql, [id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});