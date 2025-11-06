const db = require('../db');

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS habits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        name TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        archived INTEGER DEFAULT 0,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);
});

function createHabit(name, userId, callback) {
    db.run(`INSERT INTO habits (name, user_id) VALUES (?, ?)`, 
        [name, userId], 
        callback);
}

function getHabitsByUserId(userId, callback) {
    db.all(`SELECT * FROM habits WHERE user_id = ?`, [userId], callback);
}

function deleteHabit(habitId, userId, callback) {
    db.run(`DELETE FROM habits WHERE id = ? AND user_id = ?`, 
        [habitId, userId], 
        callback);
}

function archiveHabit(habitId, userId, callback) {
    db.run(`UPDATE habits SET archived = 1 WHERE id = ? AND user_id = ?`, 
        [habitId, userId], 
        callback);
}

function unarchiveHabit(habitId, userId, callback) {
    db.run(`UPDATE habits SET archived = 0 WHERE id = ? AND user_id = ?`, 
        [habitId, userId], 
        callback);
}

function updateHabitName(habitId, userId, newName, callback) {
    db.run(`UPDATE habits SET name = ? WHERE id = ? AND user_id = ?`, 
        [newName, habitId, userId], 
        callback);
}

module.exports = db;
