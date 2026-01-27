const db = require('../db');

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS habits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            type TEXT NOT NULL DEFAULT 'check',
            period TEXT NOT NULL DEFAULT 'daily',
            target_value REAL,
            unit TEXT,
            archived INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS habit_schedules (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            habit_id INTEGER NOT NULL,
            day_of_week INTEGER NOT NULL,
            FOREIGN KEY(habit_id) REFERENCES habits(id)
        )
    `);
});

function createHabit({ userId, name, type, period, targetValue, unit, daysOfWeek }, callback) {
    const t = db;
    t.run(
        `INSERT INTO habits (user_id, name, type, period, target_value, unit)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, name, type, period, targetValue || null, unit || null],
        function (err) {
            if (err) return callback(err);
            const habitId = this.lastID;

            if (period === 'daily' && Array.isArray(daysOfWeek) && daysOfWeek.length > 0) {
                const stmt = t.prepare(
                    `INSERT INTO habit_schedules (habit_id, day_of_week) VALUES (?, ?)`
                );
                for (const d of daysOfWeek) {
                    stmt.run(habitId, d);
                }
                stmt.finalize(err2 => callback(err2, { id: habitId }));
            } else {
                callback(null, { id: habitId });
            }
        }
    );
}

function getHabitsByUserId(userId, callback) {
    db.all(
        `SELECT * FROM habits WHERE user_id = ? AND archived = 0 ORDER BY created_at ASC`,
        [userId],
        callback
    );
}

function getHabitById(habitId, userId, callback) {
    db.get(
        `SELECT * FROM habits WHERE id = ? AND user_id = ?`,
        [habitId, userId],
        callback
    );
}

function getHabitSchedule(habitId, callback) {
    db.all(
        `SELECT day_of_week FROM habit_schedules WHERE habit_id = ? ORDER BY day_of_week`,
        [habitId],
        callback
    );
}

function deleteHabit(habitId, userId, callback) {
    db.run(
        `DELETE FROM habits WHERE id = ? AND user_id = ?`,
        [habitId, userId],
        function (err) {
            if (err) return callback(err);
            db.run(`DELETE FROM habit_schedules WHERE habit_id = ?`, [habitId], callback);
        }
    );
}

module.exports = {
    createHabit,
    getHabitsByUserId,
    getHabitById,
    getHabitSchedule,
    deleteHabit
};
