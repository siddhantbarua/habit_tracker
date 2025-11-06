const db = require('../db');

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        habit_id INTEGER NOT NULL,
        user_id INTEGER,
        date TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(habit_id) REFERENCES habits(id),
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);
});

function getLogsForDay(date, userId, callback) {
    db.run(`SELECT * FROM logs WHERE user_id = ? AND date = ?`,
        [date, userId],
        callback);
}

function logHabitForDay(date, habitId, userId, created_at, callback) {
    db.run(`INSERT INTO logs (habit_id, user_id, date, created_at) VALUES (?, ?, ?, ?)`,
        [habitId, userId, date, created_at],
        callback
    )
}

function deleteHabitLogForDay(id, callback) {
    db.run(`DELETE FROM logs where id = ?`,
        [id],
        callback
    )
}

module.exports = db;    