const router = require('express').Router();
const axios = require('axios');
const { verifyToken, requireRole } = require('../middleware/auth');
const { getDb } = require('../database');

const ML_API = process.env.ML_API_URL || 'http://localhost:8000';

router.use(verifyToken, requireRole('user'));

// Profil
router.get('/profile', (req, res) => {
  try {
    const db = getDb();
    const account = db.prepare(
      'SELECT id, username, email, full_name, age, created_at FROM web_accounts WHERE id = ?'
    ).get(req.user.id);
    if (!account) return res.status(404).json({ message: 'Topilmadi' });
    res.json(account);
  } catch (e) {
    res.status(500).json({ message: 'Server xatosi' });
  }
});

// Simptomlar ro'yxati (FastAPI dan)
router.get('/symptoms', async (req, res) => {
  try {
    const { data } = await axios.get(`${ML_API}/api/v1/symptoms/`, { timeout: 5000 });
    res.json(data);
  } catch (e) {
    res.status(503).json({ message: 'ML servisi mavjud emas' });
  }
});

// Hisobot yuborish — ML tahlil + Gemini → DB ga saqlash
router.post('/submit-report', async (req, res) => {
  try {
    const { symptoms, duration_days, past_diseases, chronic_diseases, allergies } = req.body;

    if (!symptoms || symptoms.length < 1) {
      return res.status(400).json({ message: 'Kamida 1 ta simptom tanlang' });
    }

    const db = getDb();
    const account = db.prepare('SELECT * FROM web_accounts WHERE id = ?').get(req.user.id);
    if (!account) return res.status(404).json({ message: 'Hisob topilmadi' });

    // users jadvalida yozuv bo'lmasa yaratamiz
    let user_db_id = account.user_db_id;
    if (!user_db_id) {
      const fakeId = -(account.id);
      const existing = db.prepare('SELECT id FROM users WHERE telegram_id = ?').get(fakeId);
      if (existing) {
        user_db_id = existing.id;
      } else {
        const r = db.prepare(
          "INSERT INTO users (telegram_id, full_name, age, is_active, created_at) VALUES (?, ?, ?, 1, datetime('now'))"
        ).run(fakeId, account.full_name, account.age || 25);
        user_db_id = r.lastInsertRowid;
      }
      db.prepare('UPDATE web_accounts SET user_db_id = ? WHERE id = ?').run(user_db_id, account.id);
    }

    // FastAPI ga to'liq tahlil so'rovi
    let aiData;
    try {
      const { data } = await axios.post(`${ML_API}/api/v1/symptoms/full-report`, {
        symptoms,
        duration_days: parseInt(duration_days) || 3,
        full_name: account.full_name,
        age: account.age || 25,
        past_diseases: past_diseases || "Ko'rsatilmagan",
        chronic_diseases: chronic_diseases || "Yo'q",
        allergies: allergies || "Yo'q",
      }, { timeout: 30000 });
      aiData = data;
    } catch (e) {
      console.error('ML API xatosi:', e.message);
      return res.status(503).json({ message: 'Tahlil qilishda xato. Qayta urinib ko\'ring.' });
    }

    // DB ga saqlash
    const result = db.prepare(`
      INSERT INTO patient_reports
        (user_id, selected_symptoms, duration_days, ai_diagnosis, ai_confidence,
         ai_top_predictions, ai_raw_response, gemini_report, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', datetime('now'))
    `).run(
      user_db_id,
      JSON.stringify(symptoms),
      parseInt(duration_days) || 3,
      aiData.ai_diagnosis,
      aiData.ai_confidence,
      JSON.stringify(aiData.ai_top_predictions),
      JSON.stringify({ context_notes: aiData.context_notes }),
      aiData.gemini_report,
    );

    res.json({
      message: "Tahlil qilindi. Shifokor tasdig'ini kuting.",
      report_id: result.lastInsertRowid,
    });

  } catch (e) {
    console.error('Submit report xatosi:', e);
    res.status(500).json({ message: 'Server xatosi' });
  }
});

// Foydalanuvchi hisobotlari — ML tafsilotlari YASHIRILGAN
router.get('/reports', (req, res) => {
  try {
    const db = getDb();
    const account = db.prepare('SELECT * FROM web_accounts WHERE id = ?').get(req.user.id);
    if (!account || !account.user_db_id) return res.json([]);

    const reports = db.prepare(
      'SELECT id, status, duration_days, selected_symptoms, doctor_comment, gemini_report, created_at, reviewed_at FROM patient_reports WHERE user_id = ? ORDER BY created_at DESC'
    ).all(account.user_db_id);

    // User uchun: ML foizlari ko'rsatilmaydi, faqat status va shifokor izohi
    const cleaned = reports.map(r => {
      let symptoms = [];
      try { symptoms = JSON.parse(r.selected_symptoms || '[]'); } catch {}
      return {
        id: r.id,
        status: r.status,
        duration_days: r.duration_days,
        symptoms_count: symptoms.length,
        selected_symptoms: symptoms,
        doctor_comment: r.status === 'approved' || r.status === 'commented' ? r.doctor_comment : null,
        created_at: r.created_at,
        reviewed_at: r.reviewed_at,
      };
    });

    res.json(cleaned);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server xatosi' });
  }
});

module.exports = router;
