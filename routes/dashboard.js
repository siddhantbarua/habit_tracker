const express = require('express');
const router = express.Router();
const { requireLogin } = require('../middleware');
const Logs = require('../models/logs');
const Habits = require('../models/habits');

function toIsoDate(d) {
    return d.toISOString().split('T')[0];
}

function getWeekBounds(dateObj) {
    const d = new Date(dateObj);
    const day = d.getDay(); // 0-6
    const diffToMonday = (day + 6) % 7; // Monday as start
    const start = new Date(d);
    start.setDate(d.getDate() - diffToMonday);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { start, end };
}

function getMonthBounds(dateObj) {
    const d = new Date(dateObj);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return { start, end };
}

router.get('/', requireLogin, (req, res) => {
    const userId = req.session.userId;
    const now = new Date();
    const startDate = new Date(now.getFullYear(), 0, 1, 12);

    Habits.getHabitsByUserId(userId, (err, habits) => {
        if (err) return res.status(500).send('DB error');
        const totalHabits = habits.length;

        Logs.getDailyCompletionCounts(userId, (err2, logs) => {
            if (err2) return res.status(500).send('DB error');
            res.render('dashboard', {
                logs,
                startDate,
                endDate: now,
                habits: totalHabits
            });
        });
    });
});

router.get('/today', requireLogin, (req, res) => {
    const userId = req.session.userId;
    const today = new Date();
    const todayIso = toIsoDate(today);
    const weekday = today.getDay(); // 0-6
    const { start: weekStart, end: weekEnd } = getWeekBounds(today);
    const { start: monthStart, end: monthEnd } = getMonthBounds(today);

    Habits.getHabitsByUserId(userId, async (err, habits) => {
        if (err) return res.status(500).send('DB error');

        // Wrap callback-style helpers into Promises for easier composition
        function getSchedule(habitId) {
            return new Promise((resolve, reject) => {
                Habits.getHabitSchedule(habitId, (e, rows) =>
                    e ? reject(e) : resolve(rows)
                );
            });
        }

        function getEntries(habitId, periodType, periodStart) {
            return new Promise((resolve, reject) => {
                Logs.getEntriesForHabitAndPeriod(
                    {
                        habitId,
                        userId,
                        periodType,
                        periodStart: periodStart
                    },
                    (e, rows) => (e ? reject(e) : resolve(rows))
                );
            });
        }

        try {
            const dueHabits = [];
            const completedHabits = [];

            for (const habit of habits) {
                let periodType = habit.period || 'daily';
                let periodStart;
                let periodEnd;

                if (periodType === 'weekly') {
                    periodStart = toIsoDate(weekStart);
                    periodEnd = toIsoDate(weekEnd);
                } else if (periodType === 'monthly') {
                    periodStart = toIsoDate(monthStart);
                    periodEnd = toIsoDate(monthEnd);
                } else {
                    periodType = 'daily';
                    periodStart = todayIso;
                    periodEnd = todayIso;
                }

                // Check schedule for daily habits
                if (periodType === 'daily') {
                    const scheduleRows = await getSchedule(habit.id);
                    const days = scheduleRows.map(r => r.day_of_week);
                    if (!days.includes(weekday)) {
                        continue; // not scheduled today
                    }
                }

                const entries = await getEntries(habit.id, periodType, periodStart);
                const currentValue = entries.reduce(
                    (sum, e) => sum + (e.value || 0),
                    0
                );

                let targetValue = 1;
                if (habit.type === 'progress' && habit.target_value != null) {
                    targetValue = habit.target_value;
                }

                const completed =
                    habit.type === 'check'
                        ? currentValue >= 1
                        : currentValue >= targetValue;

                const payload = {
                    id: habit.id,
                    name: habit.name,
                    type: habit.type,
                    period: periodType,
                    unit: habit.unit,
                    targetValue: habit.type === 'progress' ? targetValue : null,
                    currentValue,
                    remaining:
                        habit.type === 'progress'
                            ? Math.max(targetValue - currentValue, 0)
                            : null
                };

                if (completed) {
                    completedHabits.push(payload);
                } else {
                    dueHabits.push(payload);
                }
            }

            res.render('dashboard_today', {
                today: todayIso,
                habits: dueHabits,
                completedHabits
            });
        } catch (e) {
            console.error(e);
            res.status(500).send('DB error');
        }
    });
});

module.exports = router;