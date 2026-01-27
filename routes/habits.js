const express = require('express');
const router = express.Router();
const { requireLogin } = require('../middleware');
const Habits = require('../models/habits');

// List and create habits
router
    .route('/')
    .get(requireLogin, (req, res) => {
        const userId = req.session.userId;
        Habits.getHabitsByUserId(userId, (err, habits) => {
            if (err) {
                return res.status(500).send('Database error');
            }
            res.render('habits', { habits });
        });
    })
    .post(requireLogin, (req, res) => {
        const userId = req.session.userId;
        const { name, type, period, target_value, unit } = req.body;

        // daysOfWeek as array of integers 0-6 from form checkboxes named "days"
        let daysOfWeek = req.body.days || [];
        if (!Array.isArray(daysOfWeek)) daysOfWeek = [daysOfWeek];
        daysOfWeek = daysOfWeek.map(d => parseInt(d, 10)).filter(d => !Number.isNaN(d));

        Habits.createHabit(
            {
                userId,
                name,
                type: type || 'check',
                period: period || 'daily',
                targetValue: target_value ? Number(target_value) : null,
                unit: unit || null,
                daysOfWeek
            },
            err => {
                if (err) {
                    return res.status(500).send('Database error');
                }
                res.redirect('/habits');
            }
        );
    });

// Delete habit
router
    .route('/:id')
    .delete(requireLogin, (req, res) => {
        const { id } = req.params;
        const userId = req.session.userId;
        Habits.deleteHabit(id, userId, err => {
            if (err) {
                return res.status(500).send('Database error');
            }
            res.redirect('/habits');
        });
    });

module.exports = router;