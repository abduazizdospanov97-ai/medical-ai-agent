import { useEffect, useState } from 'react';
import api from '../../api';

export default function AdminDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ full_name: '', specialization: '', telegram_id: '', username: '', password: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const load = () => api.get('/admin/doctors').then(({ data }) => setDoctors(data));
  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    setLoading(true);
    try {
      await api.post('/admin/doctors', form);
      setSuccess("Shifokor muvaffaqiyatli qo'shildi!");
      setShowForm(false);
      setForm({ full_name: '', specialization: '', telegram_id: '', username: '', password: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Xato yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Shifokorni o'chirish?")) return;
    await api.delete(`/admin/doctors/${id}`);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Shifokorlar</h1>
          <p className="text-sm text-slate-500 mt-0.5">{doctors.length} ta shifokor ro'yxatda</p>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setError(''); }}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-[0.98] ${
            showForm
              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
          }`}
        >
          {showForm ? '× Yopish' : "+ Shifokor qo'shish"}
        </button>
      </div>

      {success && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-4 mb-5">
          <svg className="w-5 h-5 text-emerald-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/></svg>
          <p className="text-emerald-800 font-semibold text-sm">{success}</p>
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-800 mb-5">Yangi shifokor ma'lumotlari</h2>
          <form onSubmit={handleAdd} className="grid grid-cols-2 gap-4">
            {[
              { label: "To'liq ism", field: 'full_name', required: true, placeholder: 'Ism Familiya' },
              { label: 'Mutaxassislik', field: 'specialization', placeholder: 'Kardiolog, Nevropatolog...' },
              { label: 'Telegram ID', field: 'telegram_id', type: 'number', placeholder: '123456789' },
              { label: 'Username (login)', field: 'username', required: true, placeholder: 'doctor_username' },
              { label: 'Parol', field: 'password', type: 'password', required: true, placeholder: '••••••••' },
            ].map(({ label, field, type = 'text', required, placeholder }) => (
              <div key={field}>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {label} {required && <span className="text-red-500">*</span>}
                </label>
                <input
                  type={type}
                  required={required}
                  placeholder={placeholder}
                  value={form[field]}
                  onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent hover:border-slate-300 transition-shadow"
                />
              </div>
            ))}
            {error && (
              <div className="col-span-2 flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                <p className="text-red-600 text-sm font-medium">{error}</p>
              </div>
            )}
            <div className="col-span-2 flex gap-3 pt-1">
              <button type="submit" disabled={loading}
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white px-6 py-2.5 rounded-xl text-sm font-bold disabled:opacity-60 transition-all shadow-sm">
                {loading
                  ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Saqlanmoqda...</>
                  : 'Saqlash'
                }
              </button>
              <button type="button" onClick={() => { setShowForm(false); setError(''); }}
                className="px-6 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-[0.98]">
                Bekor qilish
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {['#', 'Shifokor', 'Mutaxassislik', 'Telegram ID', 'Holat', ''].map((h) => (
                <th key={h} className="px-4 py-3.5 text-left text-xs font-bold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {doctors.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-12 text-slate-400 text-sm">Shifokorlar yo'q</td></tr>
            ) : doctors.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="px-4 py-3.5 text-slate-400 text-xs font-mono">#{d.id}</td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center text-xs font-bold text-emerald-700 flex-shrink-0">
                      {d.full_name?.[0]?.toUpperCase() || 'D'}
                    </div>
                    <span className="font-semibold text-slate-800">{d.full_name}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-slate-500">{d.specialization || '—'}</td>
                <td className="px-4 py-3.5 text-slate-400 font-mono text-xs">{d.telegram_id || '—'}</td>
                <td className="px-4 py-3.5">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                    d.is_active
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${d.is_active ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    {d.is_active ? 'Faol' : "O'chirilgan"}
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  {d.is_active && (
                    <button
                      onClick={() => handleDelete(d.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors active:scale-[0.97]"
                    >
                      O'chirish
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
