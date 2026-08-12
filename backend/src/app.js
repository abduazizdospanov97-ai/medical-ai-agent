require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { getDb } = require('./database');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 500 }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/doctor', require('./routes/doctor'));
app.use('/api/user', require('./routes/user'));

app.get('/api/health', (req, res) => {
  try {
    const db = getDb();
    const count = db.prepare('SELECT COUNT(*) as c FROM patient_reports').get().c;
    res.json({ status: 'ok', reports: count, time: new Date() });
  } catch (e) {
    res.status(500).json({ status: 'error', message: e.message });
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Server xatosi' });
});

const PORT = process.env.PORT || 5000;

try {
  getDb(); // initialize DB connection
  console.log('✅ SQLite ulanishi muvaffaqiyatli');
  app.listen(PORT, () => console.log(`🚀 Backend http://localhost:${PORT} da ishlamoqda`));
} catch (e) {
  console.error('❌ DB xatosi:', e.message);
  process.exit(1);
}
