const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { verifyToken, requireRole } = require('../middleware/auth');
const { getDb } = require('../database');

router.use(verifyToken, requireRole('admin'));

router.get('/stats', (req, res) => {
  try {
    const db = getDb();
    const stats = {
      totalUsers: db.prepare('SELECT COUNT(*) as c FROM users').get().c,
      totalDoctors: db.prepare('SELECT COUNT(*) as c FROM doctors WHERE is_active = 1').get().c,
      totalReports: db.prepare('SELECT COUNT(*) as c FROM patient_reports').get().c,
      pendingReports: db.prepare("SELECT COUNT(*) as c FROM patient_reports WHERE LOWER(status) = 'pending'").get().c,
      approvedReports: db.prepare("SELECT COUNT(*) as c FROM patient_reports WHERE LOWER(status) = 'approved'").get().c,
      rejectedReports: db.prepare("SELECT COUNT(*) as c FROM patient_reports WHERE LOWER(status) = 'rejected'").get().c,
      commentedReports: db.prepare("SELECT COUNT(*) as c FROM patient_reports WHERE LOWER(status) = 'commented'").get().c,
    };

    const recentReports = db.prepare(
      "SELECT date(created_at) as day, status, COUNT(*) as count FROM patient_reports WHERE created_at >= datetime('now', '-7 days') GROUP BY day, status ORDER BY day"
    ).all();

    res.json({ ...stats, recentReports });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.get('/reports', (req, res) => {
  try {
    const db = getDb();
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = status ? `WHERE LOWER(pr.status) = '${status.toLowerCase()}'` : '';
    const total = db.prepare(`SELECT COUNT(*) as c FROM patient_reports pr ${where}`).get().c;
    const reports = db.prepare(`
      SELECT pr.*, u.full_name as user_name, u.age as user_age, u.telegram_id,
             d.full_name as doctor_name
      FROM patient_reports pr
      LEFT JOIN users u ON pr.user_id = u.id
      LEFT JOIN doctors d ON pr.doctor_id = d.id
      ${where}
      ORDER BY pr.created_at DESC
      LIMIT ? OFFSET ?
    `).all(parseInt(limit), offset);

    reports.forEach(r => {
      try { r.selected_symptoms = JSON.parse(r.selected_symptoms || '[]'); } catch { r.selected_symptoms = []; }
      try { r.ai_top_predictions = JSON.parse(r.ai_top_predictions || '[]'); } catch { r.ai_top_predictions = []; }
    });

    res.json({ total, page: parseInt(page), reports });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.get('/reports/:id', (req, res) => {
  try {
    const db = getDb();
    const report = db.prepare(`
      SELECT pr.*, u.full_name as user_name, u.age as user_age, u.telegram_id,
             d.full_name as doctor_name, d.specialization
      FROM patient_reports pr
      LEFT JOIN users u ON pr.user_id = u.id
      LEFT JOIN doctors d ON pr.doctor_id = d.id
      WHERE pr.id = ?
    `).get(req.params.id);

    if (!report) return res.status(404).json({ message: 'Topilmadi' });
    try { report.selected_symptoms = JSON.parse(report.selected_symptoms || '[]'); } catch { report.selected_symptoms = []; }
    try { report.ai_top_predictions = JSON.parse(report.ai_top_predictions || '[]'); } catch { report.ai_top_predictions = []; }
    try { report.ai_raw_response = JSON.parse(report.ai_raw_response || '{}'); } catch { report.ai_raw_response = {}; }

    res.json(report);
  } catch (e) {
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.get('/users', (req, res) => {
  try {
    const db = getDb();
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const total = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
    const users = db.prepare(
      'SELECT id, telegram_id, full_name, age, is_active, created_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?'
    ).all(parseInt(limit), offset);
    res.json({ total, page: parseInt(page), users });
  } catch (e) {
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.get('/doctors', (req, res) => {
  try {
    const db = getDb();
    const doctors = db.prepare('SELECT * FROM doctors ORDER BY created_at DESC').all();
    res.json(doctors);
  } catch (e) {
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.post('/doctors', async (req, res) => {
  try {
    const { full_name, specialization, telegram_id, username, password } = req.body;
    if (!full_name || !username || !password) {
      return res.status(400).json({ message: 'full_name, username, password majburiy' });
    }

    const db = getDb();
    const doctorResult = db.prepare(
      'INSERT INTO doctors (telegram_id, full_name, specialization, is_active, created_at) VALUES (?, ?, ?, 1, datetime(\'now\'))'
    ).run(telegram_id || 0, full_name, specialization || '');

    const password_hash = await bcrypt.hash(password, 10);
    db.prepare(
      'INSERT INTO web_accounts (username, email, password_hash, full_name, role, doctor_id) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(username, `${username}@doctor.local`, password_hash, full_name, 'doctor', doctorResult.lastInsertRowid);

    res.status(201).json({ message: 'Shifokor qo\'shildi', doctor_id: doctorResult.lastInsertRowid });
  } catch (e) {
    console.error(e);
    if (e.message && e.message.includes('UNIQUE')) return res.status(409).json({ message: 'Bu username band' });
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.delete('/doctors/:id', (req, res) => {
  try {
    const db = getDb();
    db.prepare('UPDATE doctors SET is_active = 0 WHERE id = ?').run(req.params.id);
    res.json({ message: 'Shifokor o\'chirildi' });
  } catch (e) {
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.get('/audit', (req, res) => {
  try {
    const db = getDb();
    const { page = 1, limit = 30 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const total = db.prepare('SELECT COUNT(*) as c FROM audit_logs').get().c;
    const logs = db.prepare(
      'SELECT al.*, u.full_name as user_name, d.full_name as doctor_name FROM audit_logs al LEFT JOIN users u ON al.user_id = u.id LEFT JOIN doctors d ON al.doctor_id = d.id ORDER BY al.created_at DESC LIMIT ? OFFSET ?'
    ).all(parseInt(limit), offset);
    res.json({ total, logs });
  } catch (e) {
    res.status(500).json({ message: 'Server xatosi' });
  }
});

module.exports = router;
