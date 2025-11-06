const express = require('express');
const router = express.Router();
const Logs = require('../models/logs');

router.route('/')

app.post('/log/:habitId', requireLogin, (req, res) => {   
    const { habitId } = req.params;
    const today = new Date().toISOString().split("T")[0];
    const userId = req.session.userId;  

    db.run(`INSERT INTO logs (habit_id, date, user_id) VALUES (?, ?, ?)`, [habitId, today, userId], (err) => {
        if (err) return res.status(500).send("DB error");
        res.redirect('/habits');
    });
})

module.exports = router;