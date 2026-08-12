import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api';

function StatCard({ icon, label, value, color, bg }) {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-shadow`}>
      <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center text-xl mb-3`}>{icon}</div>
      <div className={`text-3xl font-extrabold ${color} mb-1`}>{value ?? 0}</div>
      <div className="text-sm text-slate-500 font-medium">{label}</div>
    </div>
  );
}

export default function DoctorDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/doctor/stats').then(({ data }) => setStats(data));
  }, []);

  if (!stats) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <svg className="w-8 h-8 animate-spin text-emerald-500 mx-auto mb-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
        <p className="text-slate-400 text-sm">Yuklanmoqda...</p>
      </div>
    </div>
  );

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-slate-900">Shifokor paneli</h1>
        <p className="text-sm text-slate-500 mt-1">Bemorlar so'rovlari va statistika</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon="📋" label="Jami hisobotlar" value={stats.total}    color="text-slate-800"    bg="bg-slate-100" />
        <StatCard icon="⏳" label="Kutilmoqda"       value={stats.pending}  color="text-amber-600"    bg="bg-amber-100" />
        <StatCard icon="✅" label="Tasdiqlangan"     value={stats.approved} color="text-emerald-600"  bg="bg-emerald-100" />
        <StatCard icon="❌" label="Rad etilgan"      value={stats.rejected} color="text-red-500"      bg="bg-red-100" />
      </div>

      {stats.pending > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center flex-shrink-0">
              <span className="text-2xl">⚠️</span>
            </div>
            <div className="flex-1">
              <p className="font-bold text-amber-900 text-base">{stats.pending} ta hisobot ko'rib chiqilishini kutmoqda</p>
              <p className="text-amber-700 text-sm mt-0.5">Bemorlar sizning javobingizni kutishmoqda</p>
            </div>
            <Link
              to="/doctor/reports?status=pending"
              className="flex-shrink-0 inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-[0.98] shadow-sm"
            >
              Ko'rish →
            </Link>
          </div>
        </div>
      )}

      {stats.pending === 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/></svg>
            </div>
            <p className="font-semibold text-emerald-800">Barcha hisobotlar ko'rib chiqilgan. Zo'r ish!</p>
          </div>
        </div>
      )}
    </div>
  );
}
