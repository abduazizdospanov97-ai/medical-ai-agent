import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api';
import StatusBadge from '../../components/StatusBadge';

function Card({ title, children, className = '' }) {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-5 shadow-sm ${className}`}>
      <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4">{title}</h3>
      {children}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between items-center py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm text-slate-800 font-semibold">{value || '—'}</span>
    </div>
  );
}

export default function AdminReportDetail() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/admin/reports/${id}`).then(({ data }) => { setReport(data); setLoading(false); });
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <svg className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
        <p className="text-slate-400 text-sm">Yuklanmoqda...</p>
      </div>
    </div>
  );
  if (!report) return <div className="text-center py-16 text-slate-400">Topilmadi</div>;

  return (
    <div className="max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link
          to="/admin/reports"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
        >
          ← Orqaga
        </Link>
        <span className="text-slate-300">/</span>
        <h1 className="text-xl font-extrabold text-slate-800">Hisobot #{report.id}</h1>
        <StatusBadge status={report.status} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <Card title="Bemor ma'lumotlari">
          <Row label="Ism" value={report.user_name} />
          <Row label="Yosh" value={report.user_age} />
          <Row label="Telegram ID" value={report.telegram_id} />
        </Card>
        <Card title="AI Tahlili">
          <Row label="Tashxis" value={<span className="text-blue-700 font-bold">{report.ai_diagnosis}</span>} />
          <Row label="Ishonchlilik" value={
            <div className="flex items-center gap-2">
              <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min(Number(report.ai_confidence) || 0, 100)}%` }} />
              </div>
              <span>{report.ai_confidence?.toFixed(1)}%</span>
            </div>
          } />
          <Row label="Davomiylik" value={`${report.duration_days} kun`} />
        </Card>
      </div>

      {report.ai_top_predictions?.length > 0 && (
        <Card title="Top tashxislar (AI)" className="mb-4">
          <div className="space-y-3">
            {report.ai_top_predictions.slice(0, 3).map((p, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${i === 0 ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</span>
                <span className="flex-1 text-sm font-semibold text-slate-700">{p.disease}</span>
                <div className="w-24 bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div className={`h-2 rounded-full ${i === 0 ? 'bg-blue-500' : 'bg-slate-300'}`} style={{ width: `${Math.min(p.probability, 100)}%` }} />
                </div>
                <span className="text-xs font-bold text-slate-500 w-12 text-right">{p.probability?.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title="Belgilangan simptomlar" className="mb-4">
        <div className="flex flex-wrap gap-2">
          {(report.selected_symptoms || []).map((s) => (
            <span key={s} className="bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-lg text-xs font-semibold">
              {s.replace(/_/g, ' ')}
            </span>
          ))}
        </div>
      </Card>

      {report.gemini_report && (
        <Card title="Klinik sharh (AI)" className="mb-4">
          <p className="text-slate-700 text-sm whitespace-pre-wrap leading-relaxed">{report.gemini_report}</p>
        </Card>
      )}

      {report.doctor_comment && (
        <Card title="Shifokor izohi" className="mb-4">
          <p className="text-slate-700 text-sm leading-relaxed">{report.doctor_comment}</p>
          {report.doctor_name && <p className="text-xs text-slate-400 mt-3 font-medium">— {report.doctor_name}</p>}
        </Card>
      )}

      <div className="flex items-center gap-4 text-xs text-slate-400 font-medium mt-2">
        <span>Yaratilgan: {report.created_at ? new Date(report.created_at).toLocaleString('uz') : '—'}</span>
        {report.reviewed_at && <span>Ko'rib chiqilgan: {new Date(report.reviewed_at).toLocaleString('uz')}</span>}
      </div>
    </div>
  );
}
