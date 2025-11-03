const db = require('../db');

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS daily_summaries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        date TEXT NOT NULL,
        total_habits INTEGER DEFAULT 0,
        completed_habits INTEGER DEFAULT 0,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);
});

module.exports = db;
