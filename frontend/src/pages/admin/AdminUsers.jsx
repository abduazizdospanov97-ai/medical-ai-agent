import { useEffect, useState } from 'react';
import api from '../../api';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const limit = 20;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  useEffect(() => {
    setLoading(true);
    api.get(`/admin/users?page=${page}&limit=${limit}`).then(({ data }) => {
      setUsers(data.users);
      setTotal(data.total);
      setLoading(false);
    });
  }, [page]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Bemorlar</h1>
        <p className="text-sm text-slate-500 mt-0.5">Jami {total} ta foydalanuvchi</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {['#', 'Ism', 'Yosh', 'Username', 'Holat', "Qo'shilgan"].map((h) => (
                <th key={h} className="px-4 py-3.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-12">
                <svg className="w-6 h-6 animate-spin text-blue-500 mx-auto mb-2" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                <p className="text-slate-400 text-sm">Yuklanmoqda...</p>
              </td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-12 text-slate-400 text-sm">Foydalanuvchilar yo'q</td></tr>
            ) : users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="px-4 py-3.5 text-slate-400 text-xs font-mono">#{u.id}</td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-xs font-bold text-blue-700 flex-shrink-0">
                      {u.full_name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <span className="font-semibold text-slate-800">{u.full_name}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-slate-500">{u.age || '—'}</td>
                <td className="px-4 py-3.5 text-slate-500 font-mono text-xs">{u.username || '—'}</td>
                <td className="px-4 py-3.5">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                    u.is_active
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    {u.is_active ? 'Faol' : 'Faol emas'}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-slate-400 text-xs">{u.created_at ? new Date(u.created_at).toLocaleDateString('uz') : '—'}</td>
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
