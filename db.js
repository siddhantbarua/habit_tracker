// db.js
const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('habits.db');

// Run migrations (create tables if they don't exist)
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL
    )`);

    db.run(`
        CREATE TABLE IF NOT EXISTS habits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        user_id INTEGER,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    db.run(`
        CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        habit_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        user_id INTEGER,
        FOREIGN KEY(habit_id) REFERENCES habits(id),
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);
});

module.exports = db;
