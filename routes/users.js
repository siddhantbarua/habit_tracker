const express = require('express');
const router = express.Router();
const Users = require('../models/users');
const bcrypt = require('bcrypt');

router.route('/register')
    .get((req, res) => {
        res.render('register')
    })
    .post((req, res) => {
        const { username, password } = req.body;
        const hashedPassword = bcrypt.hashSync(password, 12);
        Users.createUser(username, hashedPassword, (err) => {
            if (err) {
                return res.status(500).send("DB error");
            }
            res.redirect('/login');
        });
    });

router.route('/login')
    .get((req, res) => {
        res.render('login')
    })
    .post((req, res) => {
        const { username, password } = req.body;
        Users.getUserByUsername(username, (err, user) => {
            if (err) return res.status(500).send("DB error");
            if (!user || !bcrypt.compareSync(password, user.password)) {
                return res.status(401).send("Invalid credentials");
            }
            req.session.userId = user.id;
            res.redirect('/dashboard');
        });
    });

router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
}); 

module.exports = router;