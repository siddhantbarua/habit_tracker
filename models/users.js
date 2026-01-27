const db = require('../db');

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL
    )`);
});

function createUser(username, hashedPassword, callback) {
    db.run(`INSERT INTO users (username, password) VALUES (?, ?)`, 
        [username, hashedPassword], 
        callback);
}

function findUserByUsername(username, callback) {
    db.get(`SELECT * FROM users WHERE username = ?`, [username], callback);
}

module.exports = {
    createUser,
    findUserByUsername,
    getUserByUsername: findUserByUsername
};    