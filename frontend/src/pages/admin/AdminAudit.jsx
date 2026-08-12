import { useEffect, useState } from 'react';
import api from '../../api';

const ACTION_INFO = {
  user_registered:   { label: "Ro'yxatdan o'tdi",   color: 'bg-blue-50 text-blue-700',    icon: '👤' },
  symptoms_submitted:{ label: 'Simptom yubordi',     color: 'bg-purple-50 text-purple-700', icon: '🌡' },
  report_created:    { label: 'Hisobot yaratildi',   color: 'bg-slate-100 text-slate-700',  icon: '📋' },
  report_approved:   { label: 'Tasdiqlandi',         color: 'bg-emerald-50 text-emerald-700', icon: '✅' },
  report_rejected:   { label: 'Rad etildi',          color: 'bg-red-50 text-red-700',       icon: '❌' },
  report_commented:  { label: "Izoh qo'shildi",      color: 'bg-indigo-50 text-indigo-700', icon: '💬' },
  doctor_login:      { label: 'Shifokor kirdi',      color: 'bg-amber-50 text-amber-700',   icon: '🔐' },
};

export default function AdminAudit() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const limit = 30;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  useEffect(() => {
    setLoading(true);
    api.get(`/admin/audit?page=${page}&limit=${limit}`).then(({ data }) => {
      setLogs(data.logs);
      setTotal(data.total);
      setLoading(false);
    });
  }, [page]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Audit jurnali</h1>
        <p className="text-sm text-slate-500 mt-0.5">Jami {total} ta yozuv</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {['Vaqt', 'Amal', 'Foydalanuvchi', 'Shifokor', 'Hisobot'].map((h) => (
                <th key={h} className="px-4 py-3.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="text-center py-12">
                <svg className="w-6 h-6 animate-spin text-blue-500 mx-auto mb-2" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                <p className="text-slate-400 text-sm">Yuklanmoqda...</p>
              </td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={5} className="text-center py-12 text-slate-400 text-sm">Loglar yo'q</td></tr>
            ) : logs.map((l) => {
              const info = ACTION_INFO[l.action] || { label: l.action, color: 'bg-slate-100 text-slate-700', icon: '•' };
              return (
                <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-3.5 text-slate-400 text-xs whitespace-nowrap">
                    {l.created_at ? new Date(l.created_at).toLocaleString('uz') : '—'}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${info.color}`}>
                      <span>{info.icon}</span>
                      {info.label}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 font-medium">{l.user_name || '—'}</td>
                  <td className="px-4 py-3.5 text-slate-600">{l.doctor_name || '—'}</td>
                  <td className="px-4 py-3.5 text-slate-400 text-xs font-mono">{l.report_id ? `#${l.report_id}` : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-5">
        <span className="text-sm text-slate-500 font-medium">
          Jami <span className="font-bold text-slate-800">{total}</span> ta
        </span>
        <div className="flex items-center gap-2">
          <button
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 bg-white rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.97]"
          >
            ← Oldingi
          </button>
          <span className="inline-flex items-center px-4 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl min-w-[80px] justify-center">
            {page} / {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 bg-white rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.97]"
          >
            Keyingi →
          </button>
        </div>
      </div>
    </div>
  );
}
