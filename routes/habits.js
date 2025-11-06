const express = require('express');
const router = express.Router();
const { requireLogin } = require('../middleware');
const db = require('../db');
const Habits = require('../models/habits');

router.route('/')
    .get(requireLogin, (req, res) => {
        const userId = req.session.userId;
        Habits.getHabitsByUserId(userId, (err, habits) => {
            if (err) {
                return res.status(500).send("Database error");
            }
            res.render('/habits', { habits })
        })
    })
    .post(requireLogin, (req, res) => {
        const userId = req.session.userId;
        const { name } = req.body;
        Habits.createHabit(name, userId, (err) => {
            if (err) {
                return res.status(500).send("Database error");
            }
            res.redirect('/habits');
        })
    })

router.route('/:id')
    .delete(requireLogin, (req, res) => {
        const { id } = req.params;
        const userId = req.session.userId;   
        Habits.deleteHabit(id, userId, (err) => {
            if (err) {
                res.status(500).send("Database error");
            }
            if (this.changes === 0) {
                return res.status(404).send("Habit not found or not authorized");
            } 
            res.sendStatus(200);
        })
    })

module.exports = router;