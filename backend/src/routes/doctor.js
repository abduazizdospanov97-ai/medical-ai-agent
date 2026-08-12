const router = require('express').Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const { getDb } = require('../database');

router.use(verifyToken, requireRole('doctor'));

const parseReport = (r) => {
  if (!r) return null;
  try { r.selected_symptoms = JSON.parse(r.selected_symptoms || '[]'); } catch { r.selected_symptoms = []; }
  try { r.ai_top_predictions = JSON.parse(r.ai_top_predictions || '[]'); } catch { r.ai_top_predictions = []; }
  return r;
};

router.get('/stats', (req, res) => {
  try {
    const db = getDb();
    res.json({
      total: db.prepare('SELECT COUNT(*) as c FROM patient_reports').get().c,
      pending: db.prepare("SELECT COUNT(*) as c FROM patient_reports WHERE LOWER(status) = 'pending'").get().c,
      approved: db.prepare("SELECT COUNT(*) as c FROM patient_reports WHERE LOWER(status) = 'approved'").get().c,
      rejected: db.prepare("SELECT COUNT(*) as c FROM patient_reports WHERE LOWER(status) = 'rejected'").get().c,
      commented: db.prepare("SELECT COUNT(*) as c FROM patient_reports WHERE LOWER(status) = 'commented'").get().c,
    });
  } catch (e) {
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
      SELECT pr.*, u.full_name as user_name, u.age as user_age
      FROM patient_reports pr
      LEFT JOIN users u ON pr.user_id = u.id
      ${where}
      ORDER BY pr.created_at DESC LIMIT ? OFFSET ?
    `).all(parseInt(limit), offset).map(parseReport);
    res.json({ total, page: parseInt(page), reports });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.get('/reports/:id', (req, res) => {
  try {
    const db = getDb();
    const report = parseReport(db.prepare(`
      SELECT pr.*, u.full_name as user_name, u.age as user_age, u.telegram_id
      FROM patient_reports pr LEFT JOIN users u ON pr.user_id = u.id
      WHERE pr.id = ?
    `).get(req.params.id));
    if (!report) return res.status(404).json({ message: 'Topilmadi' });
    res.json(report);
  } catch (e) {
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.post('/reports/:id/approve', (req, res) => {
  try {
    const db = getDb();
    const { comment } = req.body;
    db.prepare(
      "UPDATE patient_reports SET status='approved', doctor_id=?, doctor_comment=?, reviewed_at=datetime('now') WHERE id=?"
    ).run(req.user.doctor_id || null, comment || 'Shifokor tasdiqladi.', req.params.id);
    res.json({ message: 'Tasdiqlandi' });
  } catch (e) {
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.post('/reports/:id/reject', (req, res) => {
  try {
    const db = getDb();
    const { reason } = req.body;
    db.prepare(
      "UPDATE patient_reports SET status='rejected', doctor_id=?, doctor_comment=?, reviewed_at=datetime('now') WHERE id=?"
    ).run(req.user.doctor_id || null, reason || "Qo'shimcha tekshiruv zarur.", req.params.id);
    res.json({ message: 'Rad etildi' });
  } catch (e) {
    res.status(500).json({ message: 'Server xatosi' });
  }
});

router.post('/reports/:id/comment', (req, res) => {
  try {
    const { comment } = req.body;
    if (!comment || comment.trim().length < 5) return res.status(400).json({ message: 'Izoh kamida 5 ta belgi' });
    const db = getDb();
    db.prepare(
      "UPDATE patient_reports SET status='commented', doctor_id=?, doctor_comment=?, reviewed_at=datetime('now') WHERE id=?"
    ).run(req.user.doctor_id || null, comment, req.params.id);
    res.json({ message: "Izoh qo'shildi" });
  } catch (e) {
    res.status(500).json({ message: 'Server xatosi' });
  }
});

module.exports = router;
