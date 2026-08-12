import { useEffect, useState } from 'react';
import api from '../../api';
import { useAuth } from '../../AuthContext';
import SymptomForm from './SymptomForm';

const STATUS_INFO = {
  pending:   { label: 'Shifokor kutilmoqda',         icon: '⏳', cls: 'bg-amber-50 border-amber-200 text-amber-800' },
  approved:  { label: 'Shifokor tasdiqladi',          icon: '✅', cls: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
  rejected:  { label: "Qo'shimcha tekshiruv kerak",  icon: '⚠️', cls: 'bg-orange-50 border-orange-200 text-orange-800' },
  commented: { label: 'Shifokor izohi bor',           icon: '💬', cls: 'bg-blue-50 border-blue-200 text-blue-800' },
};

export default function UserDashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('reports');
  const [successMsg, setSuccessMsg] = useState('');
  const [expanded, setExpanded] = useState(null);

  const loadReports = () => {
    api.get('/user/reports').then(({ data }) => { setReports(data); setLoading(false); });
  };

  useEffect(() => { loadReports(); }, []);

  const handleSuccess = (msg) => {
    setSuccessMsg(msg);
    setView('reports');
    setLoading(true);
    setTimeout(loadReports, 500);
  };

  const pendingCount = reports.filter(r => r.status === 'pending').length;
  const doneCount = reports.filter(r => ['approved', 'commented'].includes(r.status)).length;

  return (
    <div>
      {/* Header card */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 mb-6 text-white shadow-lg shadow-blue-100">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-blue-200 text-sm font-medium mb-1">Xush kelibsiz</p>
            <h1 className="text-2xl font-extrabold mb-1">{user?.full_name} 👋</h1>
            <p className="text-blue-200 text-sm">Shaxsiy sog'liq monitoringi kabinetingiz</p>
          </div>
          <button
            onClick={() => { setView(view === 'new' ? 'reports' : 'new'); setSuccessMsg(''); }}
            className={`flex-shrink-0 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all active:scale-[0.98] ${
              view === 'new'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'bg-white/20 hover:bg-white/30 text-white border border-white/30'
            }`}
          >
            {view === 'new' ? '← Hisobotlar' : "+ Yangi so'rov"}
          </button>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3">
          {[
            { label: 'Jami', value: reports.length, icon: '📋' },
            { label: 'Kutilmoqda', value: pendingCount, icon: '⏳' },
            { label: 'Bajarilgan', value: doneCount, icon: '✅' },
          ].map(({ label, value, icon }) => (
            <div key={label} className="bg-white/15 backdrop-blur rounded-xl px-4 py-3 border border-white/20">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-base">{icon}</span>
                <span className="text-blue-200 text-xs font-medium">{label}</span>
              </div>
              <div className="text-2xl font-extrabold">{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Success message */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-6 flex items-start gap-3 shadow-sm">
          <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
            <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/></svg>
          </div>
          <div>
            <p className="font-bold text-emerald-800">{successMsg}</p>
            <p className="text-emerald-600 text-sm mt-0.5">Natija tayyor bo'lganda bu yerda ko'rinadi.</p>
          </div>
        </div>
      )}

      {/* New form */}
      {view === 'new' && <SymptomForm onSuccess={handleSuccess} />}

      {/* Reports list */}
      {view === 'reports' && (
        <>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800">Mening so'rovlarim</h2>
            {reports.length > 0 && (
              <span className="text-xs text-slate-400 font-medium">{reports.length} ta jami</span>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <svg className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                <p className="text-slate-400 text-sm">Yuklanmoqda...</p>
              </div>
            </div>
          ) : reports.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-14 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">📋</span>
              </div>
              <p className="font-bold text-slate-700 text-lg mb-1">So'rovlar yo'q</p>
              <p className="text-slate-400 text-sm mb-5">Hozircha birorta so'rov yuborilmagan</p>
              <button
                onClick={() => setView('new')}
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] shadow-sm"
              >
                + Yangi so'rov yuborish
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => {
                const si = STATUS_INFO[r.status] || STATUS_INFO.pending;
                const isOpen = expanded === r.id;
                return (
                  <div key={r.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-shadow">
                    <button
                      className="w-full text-left p-5 hover:bg-slate-50/70 transition-colors"
                      onClick={() => setExpanded(isOpen ? null : r.id)}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-xl flex-shrink-0">
                            {si.icon}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">So'rov #{r.id}</p>
                            <p className="text-sm text-slate-400 mt-0.5">{r.symptoms_count} ta simptom • {r.duration_days} kun davomida</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          <span className={`text-xs font-bold px-3 py-1.5 rounded-lg border ${si.cls}`}>{si.label}</span>
                          <span className="text-xs text-slate-400">{r.created_at ? new Date(r.created_at).toLocaleDateString('uz') : ''}</span>
                        </div>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 border-t border-slate-100">
                        <div className={`mt-4 p-4 rounded-xl border ${si.cls}`}>
                          <p className="font-bold text-sm">{si.icon} {si.label}</p>
                          {r.status === 'pending' && (
                            <p className="text-sm mt-1 opacity-80">Tahlil shifokorga yuborildi. Ko'rib chiqilgandan so'ng xabar beradi.</p>
                          )}
                        </div>

                        {(r.status === 'approved' || r.status === 'commented') && r.doctor_comment && (
                          <div className="mt-3 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                            <p className="text-xs font-extrabold text-emerald-700 mb-2 tracking-wide">💬 SHIFOKOR TAVSIYASI</p>
                            <p className="text-slate-800 text-sm leading-relaxed">{r.doctor_comment}</p>
                          </div>
                        )}

                        {r.status === 'rejected' && (
                          <div className="mt-3 bg-orange-50 border border-orange-200 rounded-xl p-4">
                            <p className="text-sm text-orange-800 font-medium">Shifokor qo'shimcha tekshiruv talab qildi. Iltimos, klinikaga murojaat qiling.</p>
                          </div>
                        )}

                        <div className="mt-4">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Simptomlar</p>
                          <div className="flex flex-wrap gap-1.5">
                            {(r.selected_symptoms || []).map(s => (
                              <span key={s} className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg text-xs font-medium">
                                {s.replace(/_/g, ' ')}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4 flex items-start gap-2 p-3 bg-red-50 border border-red-100 rounded-xl">
                          <span className="text-red-400 text-sm flex-shrink-0">⚠️</span>
                          <p className="text-xs text-red-600 font-medium">Bu yakuniy tashxis emas. Shifokorga shaxsan murojaat qilish tavsiya etiladi.</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
