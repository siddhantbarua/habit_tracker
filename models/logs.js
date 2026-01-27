const db = require('../db');

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS habit_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            habit_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            date TEXT NOT NULL,           -- calendar day entry was recorded (YYYY-MM-DD)
            period_type TEXT NOT NULL,    -- 'daily' | 'weekly' | 'monthly'
            period_start TEXT NOT NULL,   -- ISO date of period start
            period_end TEXT NOT NULL,     -- ISO date of period end
            value REAL DEFAULT 1,         -- 1 for check habits, numeric for progress
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(habit_id) REFERENCES habits(id),
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
    `);
});

function logEntry({ habitId, userId, date, periodType, periodStart, periodEnd, value }, callback) {
    db.run(
        `INSERT INTO habit_entries
            (habit_id, user_id, date, period_type, period_start, period_end, value)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [habitId, userId, date, periodType, periodStart, periodEnd, value ?? 1],
        callback
    );
}

function getEntriesForPeriod({ userId, periodType, periodStart, periodEnd }, callback) {
    db.all(
        `SELECT * FROM habit_entries
         WHERE user_id = ?
           AND period_type = ?
           AND period_start = ?
           AND period_end = ?`,
        [userId, periodType, periodStart, periodEnd],
        callback
    );
}

function getEntriesForHabitAndPeriod({ habitId, userId, periodType, periodStart }, callback) {
    db.all(
        `SELECT * FROM habit_entries
         WHERE user_id = ?
           AND habit_id = ?
           AND period_type = ?
           AND period_start = ?`,
        [userId, habitId, periodType, periodStart],
        callback
    );
}

function deleteEntriesForHabitAndPeriod({ habitId, userId, periodType, periodStart }, callback) {
    db.run(
        `DELETE FROM habit_entries
         WHERE user_id = ?
           AND habit_id = ?
           AND period_type = ?
           AND period_start = ?`,
        [userId, habitId, periodType, periodStart],
        callback
    );
}

function getDailyCompletionCounts(userId, callback) {
    db.all(
        `SELECT date, COUNT(*) as count
         FROM habit_entries
         WHERE user_id = ?
         GROUP BY date
         ORDER BY date`,
        [userId],
        callback
    );
}

module.exports = {
    logEntry,
    getEntriesForPeriod,
    getEntriesForHabitAndPeriod,
    deleteEntriesForHabitAndPeriod,
    getDailyCompletionCounts
};