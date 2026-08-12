import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api';
import StatusBadge from '../../components/StatusBadge';
import { uz } from '../../utils/symptoms';

/* ── Gemini matnini bo'limlarga ajratish ───────────────────────── */
const SECTIONS = [
  { key: 'KLINIK TASVIR',              icon: '🩺', color: 'blue'   },
  { key: 'DIQQAT QARATISH KERAK',      icon: '⚠️', color: 'amber'  },
  { key: 'TAVSIYA ETILGAN TEKSHIRUVLAR', icon: '🔬', color: 'emerald'},
  { key: 'XULOSA',                     icon: '📋', color: 'slate'  },
];

function parseGemini(text) {
  if (!text) return [];
  const result = [];
  let remaining = text;
  for (const sec of SECTIONS) {
    const idx = remaining.indexOf(sec.key + ':');
    if (idx === -1) continue;
    const start = idx + sec.key.length + 1;
    const nextIdx = SECTIONS.map(s => remaining.indexOf(s.key + ':', start))
      .filter(i => i > start)
      .reduce((a, b) => (b !== -1 && (a === -1 || b < a) ? b : a), -1);
    const content = (nextIdx === -1 ? remaining.slice(start) : remaining.slice(start, nextIdx)).trim();
    result.push({ ...sec, content });
  }
  return result.length > 0 ? result : [{ key: 'Klinik sharh', icon: '📄', color: 'slate', content: text.trim() }];
}

const COLOR = {
  blue:    { bg: 'bg-blue-50',    border: 'border-blue-200',    title: 'text-blue-700',    dot: 'bg-blue-500'    },
  amber:   { bg: 'bg-amber-50',   border: 'border-amber-200',   title: 'text-amber-700',   dot: 'bg-amber-500'   },
  emerald: { bg: 'bg-emerald-50', border: 'border-emerald-200', title: 'text-emerald-700', dot: 'bg-emerald-500' },
  slate:   { bg: 'bg-slate-50',   border: 'border-slate-200',   title: 'text-slate-700',   dot: 'bg-slate-400'   },
};

/* ── Kichik komponentlar ────────────────────────────────────────── */
function Card({ title, icon, children, className = '' }) {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden ${className}`}>
      {title && (
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center gap-2">
          {icon && <span className="text-base">{icon}</span>}
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest">{title}</h3>
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between items-center py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm text-slate-800 font-semibold">{value ?? '—'}</span>
    </div>
  );
}

function ConfidenceBar({ value, color = 'emerald' }) {
  const pct = Math.min(Number(value) || 0, 100);
  const barColor = color === 'emerald' ? 'bg-emerald-500' : 'bg-slate-300';
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-bold text-slate-600 w-10 text-right">{pct.toFixed(1)}%</span>
    </div>
  );
}

/* ── Asosiy komponent ───────────────────────────────────────────── */
export default function DoctorReportDetail() {
  const { id } = useParams();
  const [report, setReport]       = useState(null);
  const [loading, setLoading]     = useState(true);
  const [action, setAction]       = useState('');
  const [text, setText]           = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg]             = useState({ type: '', text: '' });

  const load = () =>
    api.get(`/doctor/reports/${id}`).then(({ data }) => { setReport(data); setLoading(false); });

  useEffect(() => { load(); }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true); setMsg({ type: '', text: '' });
    try {
      const body = action === 'reject' ? { reason: text } : { comment: text };
      await api.post(`/doctor/reports/${id}/${action}`, body);
      setMsg({ type: 'success', text: 'Muvaffaqiyatli saqlandi!' });
      setAction(''); setText('');
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Xato yuz berdi' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <svg className="w-8 h-8 animate-spin text-emerald-500 mx-auto mb-3" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
        <p className="text-slate-400 text-sm">Yuklanmoqda...</p>
      </div>
    </div>
  );

  if (!report) return <div className="text-center py-16 text-slate-400">Hisobot topilmadi</div>;

  const geminiSections = parseGemini(report.gemini_report);
  const symptoms = report.selected_symptoms || [];
  const topPreds = (report.ai_top_predictions || []).slice(0, 5);
  const confidence = Math.min(Number(report.ai_confidence) || 0, 100);

  const ACTIONS = [
    { key: 'approve', label: 'Tasdiqlash',    icon: '✅', active: 'bg-emerald-600 text-white', inactive: 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50' },
    { key: 'reject',  label: 'Rad etish',     icon: '❌', active: 'bg-red-500 text-white',     inactive: 'border border-red-200 text-red-700 hover:bg-red-50' },
    { key: 'comment', label: "Izoh qo'shish", icon: '💬', active: 'bg-blue-600 text-white',    inactive: 'border border-blue-200 text-blue-700 hover:bg-blue-50' },
  ];

  return (
    <div className="max-w-4xl space-y-4">

      {/* ── Header ── */}
      <div className="flex items-center gap-3 mb-2">
        <Link to="/doctor/reports"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors">
          ← Orqaga
        </Link>
        <span className="text-slate-300">/</span>
        <h1 className="text-xl font-extrabold text-slate-800">Hisobot #{report.id}</h1>
        <StatusBadge status={report.status} />
      </div>

      {/* ── 1-qator: Bemor + AI tashxis ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title="Bemor ma'lumotlari" icon="👤">
          <Row label="Ism" value={report.user_name} />
          <Row label="Yosh" value={report.user_age ? `${report.user_age} yosh` : null} />
          <Row label="Davomiylik" value={`${report.duration_days} kun`} />
          {report.past_diseases    && <Row label="O'tgan kasalliklar"  value={report.past_diseases} />}
          {report.chronic_diseases && <Row label="Surunkali kasalliklar" value={report.chronic_diseases} />}
          {report.allergiyalar     && <Row label="Allergiyalar"        value={report.allergiyalar} />}
        </Card>

        <Card title="AI tashxis natijasi" icon="🤖">
          <div className="mb-4">
            <p className="text-xs text-slate-400 font-semibold mb-1">Asosiy ehtimol</p>
            <p className="text-lg font-extrabold text-emerald-700 leading-snug">{report.ai_diagnosis}</p>
          </div>
          <div className="mb-4">
            <p className="text-xs text-slate-400 font-semibold mb-1.5">Ishonchlilik darajasi</p>
            <ConfidenceBar value={confidence} color="emerald" />
          </div>
          {topPreds.length > 1 && (
            <div>
              <p className="text-xs text-slate-400 font-semibold mb-2">Alternativ variantlar</p>
              <div className="space-y-2">
                {topPreds.slice(1).map((p, i) => (
                  <div key={i}>
                    <div className="flex justify-between mb-0.5">
                      <span className="text-xs text-slate-600 font-medium">{p.disease}</span>
                      <span className="text-xs text-slate-400">{Number(p.probability).toFixed(1)}%</span>
                    </div>
                    <ConfidenceBar value={p.probability} color="slate" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* ── Simptomlar ── */}
      {symptoms.length > 0 && (
        <Card title="Bemor belgilagan simptomlar" icon="🔍">
          <div className="flex flex-wrap gap-2">
            {symptoms.map(s => (
              <span key={s}
                title={s.replace(/_/g, ' ')}
                className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-semibold">
                {uz(s)}
              </span>
            ))}
          </div>
        </Card>
      )}

      {/* ── Gemini AI hisoboti ── */}
      {geminiSections.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-purple-50 to-slate-50 flex items-center gap-2">
            <span className="text-base">✨</span>
            <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest">Gemini AI — Klinik sharh</h3>
          </div>
          <div className="p-5 grid gap-3">
            {geminiSections.map((sec) => {
              const c = COLOR[sec.color] || COLOR.slate;
              const lines = sec.content.split('\n').filter(l => l.trim());
              const bulletLines = lines.filter(l => l.trim().startsWith('•'));
              const textLines   = lines.filter(l => !l.trim().startsWith('•'));
              return (
                <div key={sec.key} className={`rounded-xl border p-4 ${c.bg} ${c.border}`}>
                  <div className="flex items-center gap-2 mb-2.5">
                    <span className="text-base">{sec.icon}</span>
                    <span className={`text-xs font-extrabold uppercase tracking-wide ${c.title}`}>{sec.key}</span>
                  </div>
                  {textLines.map((line, i) => (
                    <p key={i} className="text-sm text-slate-700 leading-relaxed mb-1">{line.trim()}</p>
                  ))}
                  {bulletLines.length > 0 && (
                    <ul className="mt-1 space-y-1.5">
                      {bulletLines.map((line, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                          <span className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${c.dot}`}/>
                          <span>{line.replace(/^•\s*/, '').trim()}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Avvalgi izoh ── */}
      {report.doctor_comment && (
        <Card title="Shifokor izohi" icon="💬">
          <p className="text-slate-700 text-sm leading-relaxed">{report.doctor_comment}</p>
        </Card>
      )}

      {/* ── Amallar ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center gap-2">
          <span className="text-base">⚡</span>
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest">Amal</h3>
        </div>
        <div className="p-5">
          {msg.text && (
            <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl mb-4 text-sm font-semibold ${
              msg.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}>
              {msg.type === 'success'
                ? <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/></svg>
                : <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              }
              {msg.text}
            </div>
          )}

          <div className="flex gap-2 mb-4">
            {ACTIONS.map(({ key, label, icon, active, inactive }) => (
              <button key={key}
                onClick={() => { setAction(action === key ? '' : key); setText(''); }}
                className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-[0.97] ${action === key ? active : inactive}`}>
                <span>{icon}</span>{label}
              </button>
            ))}
          </div>

          {action && (
            <form onSubmit={handleSubmit}>
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                rows={4}
                placeholder={action === 'reject' ? 'Rad etish sababini yozing...' : 'Izoh va tavsiyalaringizni yozing...'}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none mb-3 hover:border-slate-300 transition-shadow"
              />
              <div className="flex gap-3">
                <button type="submit" disabled={submitting}
                  className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white px-6 py-2.5 rounded-xl text-sm font-bold disabled:opacity-60 transition-all shadow-sm">
                  {submitting
                    ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Saqlanmoqda...</>
                    : 'Yuborish'}
                </button>
                <button type="button" onClick={() => { setAction(''); setText(''); }}
                  className="px-6 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all active:scale-[0.98]">
                  Bekor qilish
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
