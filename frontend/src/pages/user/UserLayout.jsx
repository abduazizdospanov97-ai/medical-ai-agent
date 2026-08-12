import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../AuthContext';

export default function UserLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 fixed top-0 left-0 right-0 z-40 shadow-sm">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <img src="/logo.png" alt="Medical AI Agent" className="h-20 object-contain" />
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm">
                {user?.full_name?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-slate-800 leading-none">{user?.full_name}</p>
                <p className="text-xs text-slate-400 mt-0.5">Foydalanuvchi</p>
              </div>
            </div>
            <div className="w-px h-6 bg-slate-200" />
            <button onClick={() => { logout(); navigate('/login'); }}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all font-medium">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
              <span className="hidden sm:block">Chiqish</span>
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 pt-24 pb-8">
        <Outlet />
      </main>
    </div>
  );
}
