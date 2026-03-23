require("dotenv").config();
const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const http = require("http");
const { Server } = require("socket.io");
const cron = require("node-cron");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(cors());
app.use(express.json());

// Initialize SQLite Database
const db = new sqlite3.Database("./database.sqlite", (err) => {
  if (err) console.error("Error opening database:", err.message);
  else {
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        ab_group TEXT,
        push_token TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    db.run(`
      CREATE TABLE IF NOT EXISTS meals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT,
        name TEXT,
        calories INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    db.run(`
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT,
        event_name TEXT,
        metadata TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }
});

// Socket.io for real-time sync with Mobile App
io.on("connection", (socket) => {
  console.log("A client connected:", socket.id);
  socket.on("register", (userId) => {
    socket.join(userId);
    console.log(`User ${userId} registered for real-time updates`);
  });
  socket.on("disconnect", () => {
    console.log("A client disconnected");
  });
});

// Helper: Broadcast to specific user
function notifyUser(userId, event, payload) {
  io.to(userId).emit(event, payload);
}

// --- API ENDPOINTS ---

// Register User (Called by n8n or Mobile App)
app.post("/api/users", (req, res) => {
  const { id, ab_group } = req.body;
  db.run("INSERT OR IGNORE INTO users (id, ab_group) VALUES (?, ?)", [id, ab_group], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    // Also update ab_group if exists but changed
    db.run("UPDATE users SET ab_group = ? WHERE id = ?", [ab_group, id]);
    res.json({ success: true, user_id: id, ab_group });
  });
});

// Update Push Token (Called by Mobile App)
app.post("/api/users/:id/push-token", (req, res) => {
  const { id } = req.params;
  const { token } = req.body;
  db.run("UPDATE users SET push_token = ? WHERE id = ?", [token, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

// Log an Event (For A/B Test Tracking)
app.post("/api/events", (req, res) => {
  const { user_id, event_name, metadata } = req.body;
  const metaStr = metadata ? JSON.stringify(metadata) : "{}";
  db.run("INSERT INTO events (user_id, event_name, metadata) VALUES (?, ?, ?)", 
    [user_id, event_name, metaStr], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, event_id: this.lastID });
  });
});

// Get User's Meals
app.get("/api/users/:id/meals", (req, res) => {
  const { id } = req.params;
  db.all("SELECT * FROM meals WHERE user_id = ? ORDER BY created_at DESC", [id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ meals: rows });
  });
});

// Log a Meal
app.post("/api/meals", (req, res) => {
  const { user_id, name, calories } = req.body;
  db.run("INSERT INTO meals (user_id, name, calories) VALUES (?, ?, ?)", 
    [user_id, name, calories || 0], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    
    db.get("SELECT * FROM meals WHERE id = ?", [this.lastID], (err, meal) => {
      notifyUser(user_id, "meal_added", meal); // Real-time sync push
      res.json({ success: true, meal });
    });
  });
});

// Edit a Meal
app.put("/api/meals/:id", (req, res) => {
  const { id } = req.params;
  const { name, calories } = req.body;
  db.run("UPDATE meals SET name = ?, calories = ? WHERE id = ?", [name, calories, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    db.get("SELECT * FROM meals WHERE id = ?", [id], (err, meal) => {
      if (meal) notifyUser(meal.user_id, "meal_updated", meal); // Real-time sync push
      res.json({ success: true, meal });
    });
  });
});

// Delete a Meal
app.delete("/api/meals/:id", (req, res) => {
  const { id } = req.params;
  db.get("SELECT user_id FROM meals WHERE id = ?", [id], (err, row) => {
    if (!row) return res.status(404).json({ error: "Not found" });
    const user_id = row.user_id;

    db.run("DELETE FROM meals WHERE id = ?", [id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      notifyUser(user_id, "meal_deleted", { id }); // Real-time sync push
      res.json({ success: true });
    });
  });
});

// Dashboard Analytics
app.get("/api/analytics", (req, res) => {
  const analytics = {};
  
  // 1. A/B Group Distribution
  db.all("SELECT ab_group, COUNT(*) as count FROM users GROUP BY ab_group", [], (err, rows) => {
    analytics.distribution = rows;
    
    // 2. Daily Meals for past 7 days
    db.all(`
      SELECT date(created_at) as date, COUNT(*) as count 
      FROM meals 
      WHERE created_at >= date('now', '-7 days')
      GROUP BY date(created_at)
      ORDER BY date
    `, [], (err, dailyRows) => {
      analytics.daily_meals = dailyRows;
      
      // 3. Onboarding Funnel
      db.all("SELECT event_name, COUNT(*) as count FROM events WHERE event_name LIKE 'onboarding_%' GROUP BY event_name", [], (err, eventsRows) => {
        analytics.funnel = eventsRows;
        res.json(analytics);
      });
    });
  });
});

// --- CRON JOBS (Bonus Task 2) ---
// Daily Evening Reminder Push Notification (e.g., 8:00 PM)
cron.schedule("0 20 * * *", () => {
  db.all("SELECT id, push_token FROM users WHERE push_token IS NOT NULL", [], (err, users) => {
    if (err) return console.error("Cron Error fetch users", err);
    users.forEach(user => {
      // In a real app we'd batch send via Expo Server SDK:
      // fetch('https://exp.host/--/api/v2/push/send', { ... })
      console.log(`[Push Notification] Sending reminder to user ${user.id} with token ${user.push_token}`);
    });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Backend Server running on port ${PORT}`);
});
