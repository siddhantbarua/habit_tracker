const express = require('express');
const path = require('path')
const db = require('./db');
const bcrypt = require('bcrypt');
const session = require('express-session');
const methodOverride = require('method-override');

const habitsRouter = require('./routes/habits');
const logsRouter = require('./routes/logs');
const usersRouter = require('./routes/users');
const dashboardRouter = require('./routes/dashboard');

const app = express();

app.set('view engine', 'ejs')
app.set('views', path.join(__dirname, 'views'))

app.use(express.urlencoded({ extended: true }))
app.use(express.static(path.join(__dirname, 'public')))
app.use(methodOverride('_method'))

// Middleware to check if user is logged in
const requireLogin = (req, res, next) => {
    if (!req.session.userId) {
        return res.redirect('/login');
    }
    next();
};

app.use(session({
    secret: 'supersecretkey',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
        httpOnly: true
    }
}))

app.get('/', (req, res) => {
    res.redirect('/dashboard') 
})

app.use('/', usersRouter);

app.get('/dashboard', requireLogin, (req, res) => {

    const userId = req.session.userId;
    const now = new Date();
    const startDate = new Date(now.getFullYear(), 0, 1, 12);
    console.log(startDate, now);

    let habits = 0;

    db.all(`SELECT * FROM habits where user_id = ?`, [userId], (err, result) => {
        if (err) return res.status(500).send("DB error");
        habits = result.length;
    });
    console.log(habits);

    db.all(`SELECT date, COUNT(*) as count FROM logs where user_id = ? GROUP BY date`, [userId], (err, logs) => {
        if (err) return res.status(500).send("DB error");
        console.log(logs);
        console.log(habits)
        res.render('dashboard', { logs, startDate, endDate: now, habits });
    });
})

app.get('/habits', requireLogin, (req, res) => {
    const userId = req.session.userId;
    db.all('SELECT * FROM habits where user_id = ?', [userId], (err, rows) => {
        if (err) {
            return res.status(500).send("Database error")
        }
        res.render('habits', { habits: rows })
    })
})

app.post('/habits', requireLogin, (req, res) => {
    const userId = req.session.userId;  
    const { name } = req.body;
    db.run(`INSERT INTO habits (name, user_id) VALUES (?, ?)`, [name, userId], (err) => {
        if (err) return res.status(500).send("DB error");
        res.redirect('/habits');
    }); 
})

app.delete('/habits/:id', requireLogin, (req, res) => {
    const { id } = req.params;
    const userId = req.session.userId;  
    db.run(`DELETE FROM habits WHERE id = ? AND user_id = ?`, [id, userId], function(err) {
        if (err) return res.status(500).send("DB error");
        if (this.changes === 0) return res.status(404).send("Habit not found or not authorized");
        res.sendStatus(200);
    });
})

app.post('/log/:habitId', requireLogin, (req, res) => {   
    const { habitId } = req.params;
    const today = new Date().toISOString().split("T")[0];
    const userId = req.session.userId;  

    db.run(`INSERT INTO logs (habit_id, date, user_id) VALUES (?, ?, ?)`, [habitId, today, userId], (err) => {
        if (err) return res.status(500).send("DB error");
        res.redirect('/habits');
    });
})


app.listen(3000, () => {
    console.log("Connected to port 3000!")
})