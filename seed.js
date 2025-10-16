// seed.js
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('habits.db');

db.serialize(() => {
  db.run(`DELETE FROM habits`);
  db.run(`DELETE FROM logs`);

  const habits = ["Run", "Meditate", "Read", "Code", "Sleep early"];

  habits.forEach((habit) => {
    db.run(`INSERT INTO habits (name) VALUES (?)`, [habit], function (err) {
      if (err) console.error(err);

      const habitId = this.lastID;
      const logCount = Math.floor(Math.random() * 10) + 50;

      for (let i = 0; i < logCount; i++) {
        const today = new Date();
        today.setDate(today.getDate() - Math.floor(Math.random() * 365));
        const date = today.toISOString().split("T")[0];

        db.run(`INSERT INTO logs (habit_id, date) VALUES (?, ?)`, [habitId, date]);
      }

      // 👇 close after the *last* habit finishes
      if (habit === habits[habits.length - 1]) {
        console.log("Seeding complete!");
        db.close();
      }
    });
  });
});
