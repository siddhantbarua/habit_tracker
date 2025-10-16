const express = require('express');
const path = require('path')
const db = require('./db');
const bcrypt = require('bcrypt');
const session = require('express-session');
const methodOverride = require('method-override');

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

app.get('/register', (req, res) => {
    res.render('register')
})

app.post('/register', (req, res) => {
    const { username, password } = req.body;
    const hashedPassword = bcrypt.hashSync(password, 12);
    db.run(`INSERT INTO users (username, password) VALUES (?, ?)`, [username, hashedPassword], (err) => {
        if (err) {
            if (err.message.includes("UNIQUE constraint failed")) {
                return res.status(400).send("Username already exists");
            }
            return res.status(500).send(err.message);
        }
        res.redirect('/habits');
    });
})

app.get('/login', (req, res) => {
    res.render('login')
})

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ?`, [username], (err, user) => {
        if (err) return res.status(500).send("DB error");
        if (!user || !bcrypt.compareSync(password, user.password)) {
            return res.status(401).send("Invalid credentials");
        }
        req.session.userId = user.id;
        res.redirect('/habits');
    });
})

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
})

app.get('/dashboard', requireLogin, (req, res) => {
    const {startDate, endDate} = req.query;

    const start = new Date(startDate);
    const end = new Date(endDate);
    const userId = req.session.userId;

    // Difference in milliseconds → convert to days
    const diffTime = end - start;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1; 

    if (startDate && endDate) {
        db.all(`SELECT date, COUNT(*) as count FROM logs WHERE date BETWEEN ? AND ? AND user_id = ? GROUP BY date`, [startDate, endDate, userId], (err, logs) => {
            if (err) return res.status(500).send("DB error");
            console.log(logs);
            res.render('dashboard', { logs, diffDays });
        });
        return;
    }
    db.all(`SELECT date, COUNT(*) as count FROM logs where user_id = ? GROUP BY date`, [userId], (err, logs) => {
        if (err) return res.status(500).send("DB error");
        console.log(logs);
        res.render('dashboard', { logs, diffDays: 365 });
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