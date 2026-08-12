import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const NEWS = [
  { title: "Yurak kasalliklari: erta aniqlash muhimligi", desc: "Yurak kasalliklarini erta aniqlash uchun muntazam tibbiy tekshiruvlar o'tkazish tavsiya etiladi.", date: "2025-08-01", tag: "Kardiologiya", tagCls: "text-rose-600 bg-rose-50 border-rose-100" },
  { title: "Qand diabetini nazorat qilish usullari", desc: "Kundalik qon shakarini nazorat qilish va to'g'ri ovqatlanish rejimi muhim ahamiyatga ega.", date: "2025-07-28", tag: "Endokrinologiya", tagCls: "text-amber-600 bg-amber-50 border-amber-100" },
  { title: "Immunitetni kuchaytirish: tabiiy usullar", desc: "Yetarli uyqu, muntazam jismoniy mashq va vitaminga boy ovqatlar immunitetni mustahkamlaydi.", date: "2025-07-25", tag: "Umumiy salomatlik", tagCls: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  { title: "Stress va uning organizmga ta'siri", desc: "Surunkali stress bosh og'rig'i, oshqozon muammolari va immunitet susayishiga olib kelishi mumkin.", date: "2025-07-20", tag: "Psixiatriya", tagCls: "text-violet-600 bg-violet-50 border-violet-100" },
  { title: "Nafas yo'li infektsiyalaridan saqlanish", desc: "Qish mavsumida emlash, qo'llarni yuvish va sog'lom muhitda bo'lish muhim himoya choralaridir.", date: "2025-07-15", tag: "Pulmonologiya", tagCls: "text-sky-600 bg-sky-50 border-sky-100" },
  { title: "Ortiqcha vazn va sog'liq", desc: "Mutaxassis nazoratida dieta va mashqlar ortiqcha vaznga qarshi eng samarali yechimdir.", date: "2025-07-10", tag: "Nutritsiologiya", tagCls: "text-orange-600 bg-orange-50 border-orange-100" },
];

const FEATURES = [
  {
    icon: (
      <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
    ),
    bg: "bg-blue-50 border-blue-100",
    title: "AI tahlil",
    desc: "230 dan ortiq simptomni tahlil qiladigan XGBoost asosidagi sun'iy intellekt tizimi"
  },
  {
    icon: (
      <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
    ),
    bg: "bg-emerald-50 border-emerald-100",
    title: "Shifokor nazorati",
    desc: "Har bir tahlil malakali shifokor tomonidan tekshiriladi va izoh yoziladi"
  },
  {
    icon: (
      <svg className="w-6 h-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
    ),
    bg: "bg-indigo-50 border-indigo-100",
    title: "Ma'lumot xavfsizligi",
    desc: "Barcha tibbiy ma'lumotlaringiz shifrlangan va to'liq maxfiy saqlanadi"
  },
  {
    icon: (
      <svg className="w-6 h-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
    ),
    bg: "bg-amber-50 border-amber-100",
    title: "Tezkor javob",
    desc: "Daqiqalar ichida dastlabki tahlil natijasi va shifokor tavsiyasi"
  },
];

const STEPS = [
  { n: 1, title: "Ro'yxatdan o'ting", desc: "Ism, yosh va email manzilingizni kiriting — bepul va tez", icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg> },
  { n: 2, title: "Simptomlarni tanlang", desc: "230 ta simptom ichidan o'zingizga mos keladiganlarni belgilang", icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg> },
  { n: 3, title: "AI tahlil qiladi", desc: "Tizim simptomlaringizni tahlil qiladi va shifokorga yuboradi", icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg> },
  { n: 4, title: "Shifokor ko'rib chiqadi", desc: "Malakali shifokor AI tahlilini ko'rib, izoh va tavsiyalar yozadi", icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg> },
  { n: 5, title: "Natijani oling", desc: "Shifokor izohi va keyingi qadamlar haqida shaxsiy kabinetingizda ko'rasiz", icon: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  return (
    <div className="min-h-screen bg-white font-sans">

      {/* Navbar */}
      <nav className={`fixed top-0 left-0 right-0 z-50 bg-white/96 backdrop-blur-sm transition-all duration-300 ${scrolled ? 'shadow-md border-b border-gray-100' : 'border-b border-transparent'}`}>
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
          <img src="/logo.png" alt="Medical AI Agent" className="h-28 object-contain" />
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
            <a href="#about" className="hover:text-blue-600 transition-colors">Biz haqimizda</a>
            <a href="#features" className="hover:text-blue-600 transition-colors">Imkoniyatlar</a>
            <a href="#how" className="hover:text-blue-600 transition-colors">Jarayon</a>
            <a href="#news" className="hover:text-blue-600 transition-colors">Yangiliklar</a>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin' : user.role === 'doctor' ? '/doctor' : '/user'}
                className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 active:scale-[0.98] transition-all shadow-sm"
              >
                Panelga kirish
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-gray-600 hover:text-blue-600 text-sm font-semibold transition-colors px-3 py-2">Kirish</Link>
                <Link to="/register" className="inline-flex items-center gap-1.5 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 active:scale-[0.98] transition-all shadow-sm">
                  Ro'yxatdan o'tish
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-24 overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/40 to-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_-10%,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative max-w-6xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-full text-sm font-semibold mb-6 border border-blue-100">
                <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse flex-shrink-0" />
                O'zbekistonda birinchi AI tibbiy diagnostika
              </div>
              <h1 className="text-5xl font-extrabold text-gray-900 mb-5 leading-tight tracking-tight">
                Simptomlaringizni<br />
                <span className="text-blue-600">AI bilan tahlil</span><br />
                qildirib ko'ring
              </h1>
              <p className="text-lg text-gray-500 mb-8 leading-relaxed max-w-lg">
                Simptomlaringizni kiriting — zamonaviy sun'iy intellekt tahlil qiladi, malakali shifokor ko'rib chiqadi. Tez, qulay va bepul.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mb-10">
                <Link to="/register"
                  className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-xl text-base font-bold hover:bg-blue-700 active:scale-[0.98] transition-all shadow-lg shadow-blue-100">
                  Bepul boshlash
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
                </Link>
                <a href="#how"
                  className="inline-flex items-center justify-center gap-2 border-2 border-gray-200 text-gray-700 px-8 py-4 rounded-xl text-base font-semibold hover:bg-gray-50 hover:border-gray-300 active:scale-[0.98] transition-all">
                  Qanday ishlaydi?
                </a>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[['10 000+', 'Foydalanuvchi'], ['100+', 'Kasallik'], ['230+', 'Simptom'], ['95%', 'Aniqlik']].map(([v, l]) => (
                  <div key={l} className="bg-white rounded-2xl p-3 text-center border border-gray-100 shadow-sm">
                    <div className="text-xl font-extrabold text-blue-700">{v}</div>
                    <div className="text-xs text-gray-500 mt-0.5 font-medium">{l}</div>
                  </div>
                ))}
              </div>
            </div>
            {/* Right side visual */}
            <div className="hidden lg:block">
              <div className="relative">
                <div className="bg-white rounded-3xl shadow-2xl shadow-blue-100/50 border border-gray-100 p-6 max-w-sm mx-auto">
                  {/* Mock diagnosis card */}
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                      <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                    </div>
                    <div>
                      <p className="font-bold text-gray-800 text-sm">AI Tahlil natijasi</p>
                      <p className="text-xs text-gray-400">2 daqiqa oldin</p>
                    </div>
                    <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                      Tayyor
                    </span>
                  </div>
                  <div className="bg-blue-50 rounded-2xl p-4 mb-4 border border-blue-100">
                    <p className="text-xs font-bold text-blue-600 mb-1 uppercase tracking-wide">Asosiy tashxis</p>
                    <p className="font-bold text-gray-800">Upper Respiratory Infection</p>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex-1 h-2 bg-blue-100 rounded-full overflow-hidden">
                        <div className="h-2 bg-blue-500 rounded-full" style={{ width: '87%' }} />
                      </div>
                      <span className="text-xs font-bold text-blue-700">87%</span>
                    </div>
                  </div>
                  <div className="space-y-2 mb-4">
                    {[['Influenza', '71%', 'bg-indigo-400'], ['Sinusitis', '45%', 'bg-sky-400'], ['Bronchitis', '32%', 'bg-cyan-400']].map(([name, pct, color]) => (
                      <div key={name} className="flex items-center gap-3">
                        <span className="text-xs text-gray-500 w-24 flex-shrink-0">{name}</span>
                        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-1.5 ${color} rounded-full`} style={{ width: pct }} />
                        </div>
                        <span className="text-xs font-semibold text-gray-600 w-8 text-right">{pct}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['Sore throat', 'Fever', 'Cough', 'Headache', 'Fatigue'].map(s => (
                      <span key={s} className="bg-gray-100 text-gray-600 px-2 py-1 rounded-lg text-xs font-medium">{s}</span>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2">
                    <div className="w-7 h-7 bg-emerald-100 rounded-full flex items-center justify-center text-xs font-bold text-emerald-700">D</div>
                    <div>
                      <p className="text-xs font-semibold text-gray-700">Dr. Aliyev M.</p>
                      <p className="text-xs text-gray-400">Izoh qo'shdi</p>
                    </div>
                    <div className="ml-auto w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  </div>
                </div>
                {/* Floating badges */}
                <div className="absolute -top-4 -right-4 bg-white rounded-2xl shadow-lg border border-gray-100 px-4 py-2.5 flex items-center gap-2">
                  <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
                  <span className="text-xs font-bold text-gray-700">Xavfsiz & Maxfiy</span>
                </div>
                <div className="absolute -bottom-4 -left-4 bg-white rounded-2xl shadow-lg border border-gray-100 px-4 py-2.5 flex items-center gap-2">
                  <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
                  <span className="text-xs font-bold text-gray-700">2 daqiqada natija</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-3">Biz haqimizda</p>
              <h2 className="text-4xl font-extrabold text-gray-900 mb-6 leading-tight">Zamonaviy tibbiy<br/>diagnostika tizimi</h2>
              <p className="text-gray-500 text-base mb-4 leading-relaxed">
                <strong className="text-gray-800">Medical AI Agent</strong> — sun'iy intellekt texnologiyalari asosida qurilgan tibbiy pre-diagnostika tizimi. Shifokorlar va texnologiya mutaxassislari hamkorligida yaratilgan.
              </p>
              <p className="text-gray-500 text-base mb-5 leading-relaxed">
                Maqsadimiz — har bir odamga o'z sog'lig'i haqida dastlabki ma'lumot olish imkoniyatini berish. 230 dan ortiq simptomni tahlil qilib, 100 dan ortiq kasallikni aniqlash qobiliyatiga ega.
              </p>
              <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <svg className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                <p className="text-amber-800 text-sm font-medium leading-relaxed">Medical AI Agent yakuniy tashxis bermaydi — bu shifokorga yordam beruvchi dastlabki tahlil vositasi. Har doim mutaxassis bilan maslahatlashing.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>, label: 'Professional shifoxonalar bilan hamkorlik', bg: 'bg-blue-50 border-blue-100' },
                { icon: <svg className="w-6 h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"/></svg>, label: '230+ simptom bazasi', bg: 'bg-purple-50 border-purple-100' },
                { icon: <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>, label: 'XGBoost ML modeli', bg: 'bg-emerald-50 border-emerald-100' },
                { icon: <svg className="w-6 h-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9"/></svg>, label: "O'zbek tilidagi birinchi AI diagnostika", bg: 'bg-amber-50 border-amber-100' },
              ].map(({ icon, label, bg }) => (
                <div key={label} className={`rounded-2xl p-5 border ${bg} hover:shadow-md transition-shadow`}>
                  <div className="mb-3">{icon}</div>
                  <p className="text-sm font-semibold text-gray-700 leading-snug">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-3">Imkoniyatlar</p>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">Nima uchun Medical AI Agent?</h2>
            <p className="text-gray-500 text-base max-w-xl mx-auto">Zamonaviy texnologiya va mutaxassis shifokorlar birgalikda sog'ligingizni muhofaza qiladi</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map(({ icon, title, desc, bg }) => (
              <div key={title} className={`rounded-2xl p-6 border ${bg} hover:shadow-lg hover:-translate-y-1 transition-all duration-200`}>
                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-5 shadow-sm">
                  {icon}
                </div>
                <h3 className="text-base font-bold text-gray-800 mb-2">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-24 bg-white">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-3">Jarayon</p>
            <h2 className="text-4xl font-extrabold text-gray-900">Qanday ishlaydi?</h2>
          </div>
          <div className="relative">
            <div className="absolute left-[19px] top-8 bottom-8 w-0.5 bg-gradient-to-b from-blue-600 via-blue-300 to-blue-100 hidden md:block" />
            <div className="space-y-6">
              {STEPS.map(({ n, title, desc, icon }) => (
                <div key={n} className="flex items-start gap-5 relative">
                  <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-extrabold text-sm flex-shrink-0 shadow-md shadow-blue-200 z-10">
                    {n}
                  </div>
                  <div className="flex-1 bg-slate-50 rounded-2xl p-5 border border-slate-100 hover:border-blue-200 hover:bg-blue-50/20 transition-all group">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="text-blue-500 group-hover:text-blue-600 transition-colors">{icon}</span>
                      <h3 className="font-bold text-gray-800">{title}</h3>
                    </div>
                    <p className="text-gray-500 text-sm ml-8 leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* News */}
      <section id="news" className="py-24 bg-slate-50">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-3">Yangiliklar</p>
            <h2 className="text-4xl font-extrabold text-gray-900 mb-4">Tibbiy yangiliklar</h2>
            <p className="text-gray-500">Sog'liq uchun foydali ma'lumotlar</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {NEWS.map(({ title, desc, date, tag, tagCls }) => (
              <div key={title} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col">
                <span className={`self-start text-xs font-bold px-3 py-1.5 rounded-lg border mb-4 ${tagCls}`}>{tag}</span>
                <h3 className="font-bold text-gray-800 text-sm mb-2 leading-snug flex-1">{title}</h3>
                <p className="text-gray-500 text-xs leading-relaxed mb-4">{desc}</p>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                  {new Date(date).toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 relative overflow-hidden bg-gradient-to-br from-blue-600 to-indigo-700">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.12),transparent_60%)]" />
        <div className="relative max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-extrabold text-white mb-4 tracking-tight">Sog'ligingizni bugun tekshiring</h2>
          <p className="text-blue-200 text-lg mb-10 leading-relaxed">Ro'yxatdan o'tish bepul va bir necha daqiqa davom etadi.<br/>Shifokorlarimiz sizni kutmoqda.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register"
              className="inline-flex items-center justify-center gap-2 bg-white text-blue-700 px-8 py-4 rounded-xl text-base font-extrabold hover:bg-blue-50 active:scale-[0.98] transition-all shadow-xl">
              Bepul ro'yxatdan o'tish
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
            </Link>
            <Link to="/login"
              className="inline-flex items-center justify-center gap-2 border-2 border-white/30 text-white px-8 py-4 rounded-xl text-base font-semibold hover:bg-white/10 active:scale-[0.98] transition-all">
              Tizimga kirish
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-8">
            <div>
              <img src="/logo.png" alt="Medical AI Agent" className="h-24 object-contain mb-3 brightness-0 invert opacity-80" />
              <p className="text-sm text-gray-500 max-w-xs leading-relaxed">O'zbekistonda birinchi sun'iy intellekt asosidagi tibbiy pre-diagnostika tizimi.</p>
            </div>
            <div className="flex gap-12 text-sm">
              <div>
                <p className="text-white font-semibold mb-3">Sahifalar</p>
                <div className="space-y-2">
                  <a href="#about" className="block hover:text-blue-400 transition-colors">Biz haqimizda</a>
                  <a href="#features" className="block hover:text-blue-400 transition-colors">Imkoniyatlar</a>
                  <a href="#news" className="block hover:text-blue-400 transition-colors">Yangiliklar</a>
                </div>
              </div>
              <div>
                <p className="text-white font-semibold mb-3">Kirish</p>
                <div className="space-y-2">
                  <Link to="/login" className="block hover:text-blue-400 transition-colors">Tizimga kirish</Link>
                  <Link to="/register" className="block hover:text-blue-400 transition-colors">Ro'yxatdan o'tish</Link>
                </div>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row justify-between items-center gap-3 text-sm">
            <p>© 2025 Medical AI Agent. Barcha huquqlar himoyalangan.</p>
            <p className="text-xs text-gray-600">Bu tizim yakuniy tashxis bermaydi. Shifokorga murojaat qiling.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
