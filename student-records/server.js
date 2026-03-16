const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    const init = {
      students: [
        { id: 'std1', rollNo: 'CS2101', name: 'Arjun Sharma',  branch: 'CSE', year: '3rd Year', marks: 88, email: 'arjun@college.in', phone: '9876543210', address: 'Pune, MH',      password: 'pass1234', status: 'approved' },
        { id: 'std2', rollNo: 'EC2205', name: 'Priya Nair',    branch: 'ECE', year: '2nd Year', marks: 74, email: 'priya@college.in', phone: '9012345678', address: 'Kochi, KL',     password: 'pass1234', status: 'approved' },
        { id: 'std3', rollNo: 'ME1903', name: 'Rahul Verma',   branch: 'ME',  year: '4th Year', marks: 62, email: 'rahul@college.in', phone: '8765432109', address: 'Jaipur, RJ',    password: 'pass1234', status: 'approved' },
        { id: 'std4', rollNo: 'IT2401', name: 'Sneha Iyer',    branch: 'IT',  year: '1st Year', marks: 95, email: 'sneha@college.in', phone: '9123456789', address: 'Chennai, TN',   password: 'pass1234', status: 'approved' },
        { id: 'std5', rollNo: 'CE2302', name: 'Mohammed Ali',  branch: 'CE',  year: '2nd Year', marks: 55, email: 'ali@college.in',   phone: '9234567890', address: 'Hyderabad, TS', password: 'pass1234', status: 'approved' },
      ],
      pending: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2));
    return init;
  }
  const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  if (!data.pending) data.pending = [];
  return data;
}

function writeDB(data) { fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2)); }
function uid() { return 'std_' + Math.random().toString(36).slice(2, 10); }
function safe(s) { const { password, ...rest } = s; return rest; }

// ════════════════════════════
//  STUDENT SELF-REGISTER
// ════════════════════════════
app.post('/api/register', (req, res) => {
  const { rollNo, name, branch, year, email, phone, address, password } = req.body;
  if (!rollNo || !name || !branch || !year || !password)
    return res.status(400).json({ error: 'Roll No, Name, Branch, Year and Password are required.' });
  const db = readDB();
  // Check not already approved student
  if (db.students.find(s => s.rollNo === rollNo))
    return res.status(409).json({ error: 'Roll No already exists as an approved student.' });
  // Check not already pending
  if (db.pending.find(p => p.rollNo === rollNo))
    return res.status(409).json({ error: 'A registration request for this Roll No is already pending approval.' });
  const entry = {
    id: uid(), rollNo, name, branch, year,
    email: email||'', phone: phone||'', address: address||'',
    password,
    submittedAt: new Date().toLocaleDateString('en-IN')
  };
  db.pending.push(entry);
  writeDB(db);
  res.status(201).json({ message: 'Registration submitted! Wait for admin approval.' });
});

// ════════════════════════════
//  STUDENT LOGIN
// ════════════════════════════
app.post('/api/student-login', (req, res) => {
  const { rollNo, password } = req.body;
  if (!rollNo || !password) return res.status(400).json({ error: 'Roll No and password required.' });
  const db = readDB();
  // Check if pending
  const pending = db.pending.find(p => p.rollNo === rollNo);
  if (pending) return res.status(403).json({ error: 'Your registration is pending admin approval. Please wait.' });
  const student = db.students.find(s => s.rollNo === rollNo && s.password === password);
  if (!student) return res.status(401).json({ error: 'Invalid Roll No or password.' });
  res.json(safe(student));
});

// ════════════════════════════
//  ADMIN — PENDING
// ════════════════════════════

// GET all pending
app.get('/api/pending', (req, res) => {
  const db = readDB();
  res.json(db.pending);
});

// APPROVE a pending registration
app.post('/api/pending/:id/approve', (req, res) => {
  const db = readDB();
  const idx = db.pending.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Pending request not found.' });
  const entry = db.pending[idx];
  // Move to students with marks=0 (admin fills marks later)
  const student = { ...entry, marks: Number(req.body.marks)||0, status: 'approved' };
  db.students.push(student);
  db.pending.splice(idx, 1);
  writeDB(db);
  res.json(safe(student));
});

// REJECT a pending registration
app.delete('/api/pending/:id', (req, res) => {
  const db = readDB();
  const idx = db.pending.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Pending request not found.' });
  db.pending.splice(idx, 1);
  writeDB(db);
  res.json({ success: true });
});

// ════════════════════════════
//  STUDENTS CRUD
// ════════════════════════════
app.get('/api/students', (req, res) => { const db = readDB(); res.json(db.students.map(safe)); });
app.get('/api/students/:id', (req, res) => {
  const db = readDB();
  const s = db.students.find(s => s.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'Student not found.' });
  res.json(safe(s));
});
app.post('/api/students', (req, res) => {
  const { rollNo, name, branch, year, marks, email, phone, address, password } = req.body;
  if (!rollNo || !name || !branch || !year || marks === undefined)
    return res.status(400).json({ error: 'Roll No, Name, Branch, Year and Marks are required.' });
  const db = readDB();
  if (db.students.find(s => s.rollNo === rollNo)) return res.status(409).json({ error: 'Roll No already exists.' });
  const student = { id: uid(), rollNo, name, branch, year, marks: Number(marks), email: email||'', phone: phone||'', address: address||'', password: password||'pass1234', status: 'approved' };
  db.students.push(student);
  writeDB(db);
  res.status(201).json(safe(student));
});
app.put('/api/students/:id', (req, res) => {
  const db = readDB();
  const idx = db.students.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Student not found.' });
  const dup = db.students.find(s => s.rollNo === req.body.rollNo && s.id !== req.params.id);
  if (dup) return res.status(409).json({ error: 'Roll No already exists.' });
  db.students[idx] = { ...db.students[idx], ...req.body, id: req.params.id, marks: Number(req.body.marks), password: req.body.password || db.students[idx].password };
  writeDB(db);
  res.json(safe(db.students[idx]));
});
app.delete('/api/students/:id', (req, res) => {
  const db = readDB();
  const idx = db.students.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Student not found.' });
  db.students.splice(idx, 1); writeDB(db); res.json({ success: true });
});
app.delete('/api/students', (req, res) => {
  const db = readDB(); db.students = []; writeDB(db); res.json({ success: true });
});

// ── Stats ──
app.get('/api/stats', (req, res) => {
  const db = readDB(); const s = db.students; const total = s.length;
  const avg = total ? (s.reduce((a, x) => a + x.marks, 0) / total).toFixed(1) : 0;
  const top = total ? Math.max(...s.map(x => x.marks)) : 0;
  const gradeA = s.filter(x => x.marks >= 85).length;
  const pendingCount = db.pending.length;
  res.json({ total, avg, top, gradeA, pendingCount });
});

// ── Rankings ──
app.get('/api/rankings', (req, res) => {
  const db = readDB();
  const ranked = db.students.map(safe).sort((a, b) => b.marks - a.marks).map((s, i) => ({ ...s, rank: i + 1 }));
  res.json(ranked);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n✅ StudentPro running at http://localhost:${PORT}`);
  console.log(`   Admin   → username: admin   | password: admin123`);
  console.log(`   Student → Roll No: CS2101   | password: pass1234\n`);
});
