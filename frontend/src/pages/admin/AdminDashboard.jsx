import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '../../api';

const COLORS = ['#f59e0b', '#22c55e', '#ef4444', '#3b82f6'];

function StatCard({ label, value, sub, color, icon }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {icon && <span className="text-xl">{icon}</span>}
      </div>
      <p className={`text-3xl font-extrabold ${color}`}>{value ?? '—'}</p>
      {sub && <p className="text-xs text-slate-400 mt-1.5 font-medium">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats').then(({ data }) => { setStats(data); setLoading(false); });
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <svg className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
        <p className="text-slate-400 text-sm">Yuklanmoqda...</p>
      </div>
    </div>
  );
  if (!stats) return null;

  const pieData = [
    { name: 'Kutilmoqda', value: stats.pendingReports },
    { name: 'Tasdiqlandi', value: stats.approvedReports },
    { name: 'Rad etildi', value: stats.rejectedReports },
    { name: 'Izoh', value: stats.commentedReports },
  ].filter(d => d.value > 0);

  const dayMap = {};
  (stats.recentReports || []).forEach(({ day, count }) => {
    dayMap[day] = (dayMap[day] || 0) + parseInt(count);
  });
  const barData = Object.entries(dayMap).map(([day, count]) => ({ day: day.slice(5), count }));

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-slate-900">Umumiy ko'rsatkichlar</h1>
        <p className="text-sm text-slate-500 mt-1">Tizim statistikasi va faoliyat xulosasi</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Jami bemorlar" value={stats.totalUsers} color="text-slate-900" icon="👥" />
        <StatCard label="Faol shifokorlar" value={stats.totalDoctors} color="text-blue-600" icon="👨‍⚕️" />
        <StatCard label="Jami murojaat" value={stats.totalReports} color="text-slate-900" icon="📋" />
        <StatCard label="Ko'rib chiqilmagan" value={stats.pendingReports} color="text-amber-600" icon="⏳" sub="tezkor ko'rib chiqish zarur" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <StatCard label="Tasdiqlangan" value={stats.approvedReports} color="text-emerald-600" icon="✅" />
        <StatCard label="Rad etilgan" value={stats.rejectedReports} color="text-red-500" icon="❌" />
        <StatCard label="Izoh bilan" value={stats.commentedReports} color="text-blue-600" icon="💬" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-sm font-bold text-slate-700 mb-5 uppercase tracking-wide">So'nggi 7 kun murojaatlari</h2>
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={barData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                  cursor={{ fill: '#f1f5f9' }}
                />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-slate-400 text-center py-16 text-sm">Ma'lumot yo'q</p>}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-sm font-bold text-slate-700 mb-5 uppercase tracking-wide">Murojaat holatlari</h2>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value" paddingAngle={3}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                    formatter={(v, n) => [v, n]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-3 justify-center mt-2">
                {pieData.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i] }} />
                    {d.name}: <span className="font-bold text-slate-800">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : <p className="text-slate-400 text-center py-16 text-sm">Ma'lumot yo'q</p>}
        </div>
      </div>
    </div>
  );
}
