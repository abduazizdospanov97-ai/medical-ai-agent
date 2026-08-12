import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext';

export default function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', full_name: '', age: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      login(data);
      navigate('/user');
    } catch (err) {
      setError(err.response?.data?.message || 'Xato yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { label: "To'liq ism", field: 'full_name', placeholder: 'Ism Familiya', type: 'text', autoComplete: 'name' },
    { label: 'Username', field: 'username', placeholder: 'username123', type: 'text', autoComplete: 'username' },
    { label: 'Email', field: 'email', placeholder: 'email@example.com', type: 'email', autoComplete: 'email' },
    { label: 'Yosh', field: 'age', placeholder: '25', type: 'number', autoComplete: 'off' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-indigo-700 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative">
          <img src="/logo.png" alt="Medical AI Agent" className="h-28 object-contain brightness-0 invert" />
        </div>
        <div className="relative">
          <h2 className="text-4xl font-extrabold text-white mb-4 leading-tight">Sog'ligingizni<br/>nazorat qiling</h2>
          <p className="text-blue-200 text-lg leading-relaxed mb-10">Ro'yxatdan o'tib, shifokorlarimiz bilan bog'laning va sog'lig'ingizni tekshiring.</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { n: '230+', l: 'Simptom' },
              { n: '100+', l: 'Kasallik' },
              { n: '95%', l: 'Aniqlik' },
              { n: '24/7', l: 'Mavjud' },
            ].map(({ n, l }) => (
              <div key={l} className="bg-white/10 rounded-xl p-3 text-center">
                <div className="text-white font-extrabold text-xl">{n}</div>
                <div className="text-blue-200 text-xs mt-0.5">{l}</div>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-blue-300 text-sm">© 2025 MedAI</p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="mb-7">
            <img src="/logo.png" alt="Medical AI Agent" className="h-28 object-contain mb-6" />
            <h1 className="text-2xl font-extrabold text-slate-900 mb-1">Yangi hisob yaratish</h1>
            <p className="text-slate-500 text-sm">Ma'lumotlaringizni to'ldiring</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {fields.map(({ label, field, placeholder, type, autoComplete }) => (
              <div key={field}>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>
                <input
                  type={type}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-shadow hover:border-slate-300"
                  placeholder={placeholder}
                  required
                  autoComplete={autoComplete}
                  value={form[field]}
                  onChange={e => setForm({ ...form, [field]: e.target.value })}
                />
              </div>
            ))}

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Parol</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-shadow hover:border-slate-300"
                  placeholder="Kamida 6 ta belgi"
                  required
                  autoComplete="new-password"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPass
                    ? <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                    : <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                  }
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                <p className="text-red-600 text-sm font-medium">{error}</p>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold py-3.5 rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed text-sm shadow-sm shadow-blue-200 flex items-center justify-center gap-2 mt-1">
              {loading
                ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Ro'yxatdan o'tilmoqda...</>
                : "Ro'yxatdan o'tish"
              }
            </button>
          </form>

          <div className="mt-6 text-center space-y-3">
            <p className="text-sm text-slate-500">
              Hisobingiz bormi?{' '}
              <Link to="/login" className="text-blue-600 font-bold hover:text-blue-700 transition-colors">Kirish</Link>
            </p>
            <Link to="/home" className="block text-xs text-slate-400 hover:text-slate-600 transition-colors">← Bosh sahifaga qaytish</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
