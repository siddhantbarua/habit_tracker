const express = require('express');
const router = express.Router();
const Logs = require('../models/logs');
const Habits = require('../models/habits');
const { requireLogin } = require('../middleware');

function getWeekBounds(dateObj) {
    const d = new Date(dateObj);
    const day = d.getDay(); // 0-6
    const diffToMonday = (day + 6) % 7; // Monday as start
    const start = new Date(d);
    start.setDate(d.getDate() - diffToMonday);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const toIso = dt => dt.toISOString().split('T')[0];
    return { start: toIso(start), end: toIso(end) };
}

function getMonthBounds(dateObj) {
    const d = new Date(dateObj);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const toIso = dt => dt.toISOString().split('T')[0];
    return { start: toIso(start), end: toIso(end) };
}

// Log a check-style habit completion for "today" (or progress with optional value)
router.post('/:habitId', requireLogin, (req, res) => {
    const { habitId } = req.params;
    const userId = req.session.userId;
    const today = new Date();
    const todayIso = today.toISOString().split('T')[0];

    Habits.getHabitById(habitId, userId, (err, habit) => {
        if (err) return res.status(500).send('DB error');
        if (!habit) return res.status(404).send('Habit not found');

        let periodType = habit.period || 'daily';
        let periodStart;
        let periodEnd;

        if (periodType === 'weekly') {
            const { start, end } = getWeekBounds(today);
            periodStart = start;
            periodEnd = end;
        } else if (periodType === 'monthly') {
            const { start, end } = getMonthBounds(today);
            periodStart = start;
            periodEnd = end;
        } else {
            periodType = 'daily';
            periodStart = todayIso;
            periodEnd = todayIso;
        }

        const value =
            habit.type === 'progress' && req.body.value
                ? Number(req.body.value)
                : 1;

        Logs.logEntry(
            {
                habitId,
                userId,
                date: todayIso,
                periodType,
                periodStart,
                periodEnd,
                value
            },
            err2 => {
                if (err2) return res.status(500).send('DB error');
                res.redirect('/dashboard/today');
            }
        );
    });
});

// Undo completion for the current period (remove all entries for this habit & period)
router.post('/:habitId/undo', requireLogin, (req, res) => {
    const { habitId } = req.params;
    const userId = req.session.userId;
    const today = new Date();
    const todayIso = today.toISOString().split('T')[0];

    Habits.getHabitById(habitId, userId, (err, habit) => {
        if (err) return res.status(500).send('DB error');
        if (!habit) return res.status(404).send('Habit not found');

        let periodType = habit.period || 'daily';
        let periodStart;

        if (periodType === 'weekly') {
            const { start } = getWeekBounds(today);
            periodStart = start;
        } else if (periodType === 'monthly') {
            const { start } = getMonthBounds(today);
            periodStart = start;
        } else {
            periodType = 'daily';
            periodStart = todayIso;
        }

        Logs.deleteEntriesForHabitAndPeriod(
            {
                habitId,
                userId,
                periodType,
                periodStart
            },
            err2 => {
                if (err2) return res.status(500).send('DB error');
                res.redirect('/dashboard/today');
            }
        );
    });
});

module.exports = router;