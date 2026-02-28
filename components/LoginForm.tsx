
import React, { useState } from 'react';
import { AppUser } from '../types';
import { useTranslation } from '../App';
import { TASKY_LOGO, USERS as INITIAL_USERS } from '../constants';

interface LoginFormProps {
  onLogin: (user: AppUser) => void;
  onRegister: (email: string, pass: string, name: string) => Promise<void>;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLogin, onRegister }) => {
  const { t, users } = useTranslation();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (isRegisterMode) {
      try {
        await onRegister(username, password, fullName);
      } catch (err: any) {
        setError(err.message || 'Registration failed');
        setLoading(false);
      }
    } else {
      // 1. Έλεγχος στη βάση δεδομένων (Firestore)
      let user = users.find(u => u.username === username && u.password === password);
      
      // 2. Fallback στους αρχικούς χρήστες (για τον Elias αν η βάση είναι άδεια)
      if (!user) {
        user = INITIAL_USERS.find(u => u.username === username && u.password === password);
      }

      if (user) {
        onLogin(user);
      } else {
        setError(t('invalidCredentials'));
        setLoading(false);
      }
    }
  };

  const inputClasses = "block w-full pl-14 pr-6 py-5 bg-white/10 border border-white/20 rounded-2xl focus:ring-2 focus:ring-orange-600 focus:border-orange-600 focus:bg-white/20 outline-none transition-all text-white font-bold placeholder-slate-500 shadow-inner caret-[#ea580c]";
  const labelClasses = "block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1";

  return (
    <div className="min-h-screen bg-[#050b18] flex items-center justify-center p-6 relative overflow-hidden font-sans">
      <style>{`
        input { caret-color: #ea580c !important; }
      `}</style>
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-600/20 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[150px]"></div>
      
      <div className="w-full max-w-md relative z-10 animate-in fade-in slide-in-from-bottom-8 duration-1000">
        <div className="text-center mb-10">
          <div className="inline-block p-1 bg-white rounded-[2rem] shadow-[0_20px_50px_rgba(234,88,12,0.3)] mb-6 transform hover:scale-110 transition-transform duration-500 cursor-pointer">
            <img src={TASKY_LOGO} alt="TASKY" className="w-20 h-20 object-cover rounded-[1.7rem]" />
          </div>
          <h1 className="text-5xl font-black text-white tracking-tighter uppercase mb-2 drop-shadow-2xl">
            {t('appTitle')}
          </h1>
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.5em] opacity-60">
            {isRegisterMode ? 'New Account Registration' : t('loginSubtitle')}
          </p>
        </div>

        <div className="bg-white/5 backdrop-blur-2xl rounded-[3rem] border border-white/10 shadow-2xl p-10 relative group transition-all duration-500 hover:border-white/20">
          <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-br from-white/5 to-transparent pointer-events-none"></div>
          
          <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center animate-in shake duration-300">
                <svg className="w-5 h-5 text-red-500 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-xs text-red-400 font-black uppercase tracking-widest">{error}</p>
              </div>
            )}

            <div className="space-y-4">
              {isRegisterMode && (
                <div className="space-y-2 animate-in slide-in-from-top-2">
                  <label className={labelClasses}>{t('fullName')}</label>
                  <div className="relative group">
                    <span className="absolute inset-y-0 left-0 pl-5 flex items-center text-slate-500 group-focus-within:text-orange-500 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm5 3a2 2 0 100-4 2 2 0 000 4z" /></svg>
                    </span>
                    <input
                      type="text"
                      required
                      className={inputClasses}
                      placeholder="Elias Papas"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className={labelClasses}>{isRegisterMode ? 'Email Address' : t('username')}</label>
                <div className="relative group">
                  <span className="absolute inset-y-0 left-0 pl-5 flex items-center text-slate-500 group-focus-within:text-orange-500 transition-colors">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </span>
                  <input
                    type={isRegisterMode ? "email" : "text"}
                    required
                    className={inputClasses}
                    placeholder={isRegisterMode ? "example@email.com" : ""}
                    value={username}
                    onChange={(e) => { setUsername(e.target.value); setError(''); }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className={labelClasses}>{t('password')}</label>
                <div className="relative group">
                  <span className="absolute inset-y-0 left-0 pl-5 flex items-center text-slate-500 group-focus-within:text-orange-500 transition-colors">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </span>
                  <input
                    type="password"
                    required
                    className={inputClasses}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-orange-600 to-orange-500 text-white font-black py-5 rounded-2xl shadow-[0_15px_30px_rgba(234,88,12,0.3)] hover:shadow-[0_20px_40px_rgba(234,88,12,0.4)] hover:-translate-y-1 active:translate-y-0 transition-all uppercase tracking-[0.2em] text-sm mt-4 overflow-hidden relative group"
            >
              {loading ? (
                <svg className="animate-spin h-5 w-5 mx-auto text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
              ) : (
                <span className="relative z-10">{isRegisterMode ? 'Create Account' : t('login')}</span>
              )}
              <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out"></div>
            </button>

            <div className="text-center">
              <button 
                type="button"
                onClick={() => { setIsRegisterMode(!isRegisterMode); setError(''); }}
                className="text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-orange-500 transition-colors"
              >
                {isRegisterMode ? 'Already have an account? Sign In' : 'Need an account? Register Now'}
              </button>
            </div>
          </form>

          <div className="mt-10 pt-8 border-t border-white/5 text-center">
            <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.4em] leading-relaxed">
              Proprietary Compliance Operating System<br/>
              <span className="text-slate-600">© {new Date().getFullYear()} TASKY GLOBAL ENTERPRISE</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
