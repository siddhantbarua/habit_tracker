const express = require('express');
const path = require('path')
const db = require('./db');
const session = require('express-session');
const methodOverride = require('method-override');
const { requireLogin } = require('./middleware');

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

app.use('/habits', habitsRouter);
app.use('/logs', logsRouter);
app.use('/', usersRouter);
app.use('/dashboard', dashboardRouter);

app.listen(3000, () => {
    console.log("Connected to port 3000!")
})