import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api';
import StatusBadge from '../../components/StatusBadge';

const STATUSES = ['', 'pending', 'approved', 'rejected', 'commented'];
const LABELS = { '': 'Barchasi', pending: 'Kutilmoqda', approved: 'Tasdiqlandi', rejected: 'Rad etildi', commented: 'Izoh' };

export default function DoctorReports() {
  const [searchParams] = useSearchParams();
  const [reports, setReports] = useState([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const limit = 20;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit });
    if (status) params.set('status', status);
    const { data } = await api.get(`/doctor/reports?${params}`);
    setReports(data.reports);
    setTotal(data.total);
    setLoading(false);
  };

  useEffect(() => { load(); }, [status, page]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Bemorlar hisobotlari</h1>
        <p className="text-sm text-slate-500 mt-0.5">Jami {total} ta murojaat</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => { setStatus(s); setPage(1); }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] ${
              status === s
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            {LABELS[s]}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {['#', 'Bemor', 'Yosh', 'Tashxis', 'Ishonchlilik', 'Holat', 'Sana', ''].map((h) => (
                <th key={h} className="px-4 py-3.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={8} className="text-center py-12">
                <svg className="w-6 h-6 animate-spin text-emerald-500 mx-auto mb-2" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                <p className="text-slate-400 text-sm">Yuklanmoqda...</p>
              </td></tr>
            ) : reports.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-12 text-slate-400 text-sm">Hisobotlar topilmadi</td></tr>
            ) : reports.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="px-4 py-3.5 text-slate-400 text-xs font-mono">#{r.id}</td>
                <td className="px-4 py-3.5 font-semibold text-slate-800">{r.user_name || '—'}</td>
                <td className="px-4 py-3.5 text-slate-500">{r.user_age || '—'}</td>
                <td className="px-4 py-3.5 text-slate-700 max-w-[180px] truncate">{r.ai_diagnosis || '—'}</td>
                <td className="px-4 py-3.5">
                  {r.ai_confidence ? (
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(Number(r.ai_confidence), 100)}%` }} />
                      </div>
                      <span className="text-slate-600 text-xs font-medium">{Number(r.ai_confidence).toFixed(1)}%</span>
                    </div>
                  ) : '—'}
                </td>
                <td className="px-4 py-3.5"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-3.5 text-slate-400 text-xs">{r.created_at ? new Date(r.created_at).toLocaleDateString('uz') : '—'}</td>
                <td className="px-4 py-3.5">
                  <Link
                    to={`/doctor/reports/${r.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors active:scale-[0.97]"
                  >
                    Ko'rish →
                  </Link>
                </td>
              </tr>
            ))}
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
