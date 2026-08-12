const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../database');

const sign = (payload) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'Username va parol kerak' });

    if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
      const token = sign({ id: 0, username, role: 'admin', full_name: 'Admin' });
      return res.json({ token, role: 'admin', full_name: 'Admin', username });
    }

    const db = getDb();
    const account = db.prepare('SELECT * FROM web_accounts WHERE username = ? AND is_active = 1').get(username);
    if (!account) return res.status(401).json({ message: 'Foydalanuvchi topilmadi' });

    const valid = await bcrypt.compare(password, account.password_hash);
    if (!valid) return res.status(401).json({ message: 'Parol noto\'g\'ri' });

    const token = sign({
      id: account.id, username: account.username, role: account.role,
      full_name: account.full_name, doctor_id: account.doctor_id, user_db_id: account.user_db_id,
    });

    res.json({ token, role: account.role, full_name: account.full_name, username: account.username });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { username, email, password, full_name, age } = req.body;
    if (!username || !email || !password || !full_name || !age) {
      return res.status(400).json({ message: 'Barcha maydonlar to\'ldirilishi shart' });
    }
    if (password.length < 6) return res.status(400).json({ message: 'Parol kamida 6 ta belgi' });

    const db = getDb();
    const exists = db.prepare('SELECT id FROM web_accounts WHERE username = ? OR email = ?').get(username, email);
    if (exists) return res.status(409).json({ message: 'Bu username yoki email band' });

    const password_hash = await bcrypt.hash(password, 10);
    const result = db.prepare(
      'INSERT INTO web_accounts (username, email, password_hash, full_name, age, role) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(username, email, password_hash, full_name, parseInt(age), 'user');

    const token = sign({ id: result.lastInsertRowid, username, role: 'user', full_name });
    res.status(201).json({ token, role: 'user', full_name, username });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.get('/me', require('../middleware/auth').verifyToken, (req, res) => {
  res.json(req.user);
});

module.exports = router;
