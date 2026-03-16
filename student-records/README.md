# StudentPro — Student Records System

## 🚀 How to Run

### Step 1 — Open folder in VS Code
Right-click the `student-records` folder → Open with VS Code

### Step 2 — Open Terminal
Press Ctrl + ` (backtick)

### Step 3 — Install packages (only once)
```
npm install
```

### Step 4 — Start the server
```
node server.js
```

### Step 5 — Open in browser
Go to: http://localhost:3000

---

## 🔐 Admin Login
- Username: admin
- Password: admin123

---

## 🌐 Access from other devices (same WiFi)
1. Open CMD → type `ipconfig` → find IPv4 Address (e.g. 192.168.1.5)
2. On any device on same WiFi → open: http://192.168.1.5:3000
3. All data is shared in real time!

---

## ✨ Features
- Dashboard with stats & grade distribution chart
- Add, Edit, View, Delete students
- Search by name, roll no, branch
- Filter by branch and grade
- Sort by any column
- Pagination (8 per page)
- Export to CSV
- Data saved in db.json (persists across restarts)
