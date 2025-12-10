import React, { useState } from 'react';
import { Button } from './Button';
import { User, Tenant } from '../types';
import { useUI } from '../contexts/UIContext';
import { supabase } from '../services/supabase';
import api from '../services/api';

interface LoginScreenProps {
  onLogin: (user: User, tenant: Tenant) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const { theme, toggleTheme, addToast } = useUI();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // 1. Authenticate with Supabase
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.session) {
        // 2. Fetch User Profile from Backend (using the new Token)
        // Check api.ts to ensure it grabs the token from supabase.auth.getSession or similar
        // For now, let's manually set the header here if api.ts isn't fully reactive essentially
        // But better: let api.ts handle it or use a helper. 

        // We need to ensure axios sends the token. 
        // Let's set it globally for this session.
        api.defaults.headers.common['Authorization'] = `Bearer ${data.session.access_token}`;

        const response = await api.get('/users/me');
        const userProfile = response.data;

        if (userProfile) {
          // Transform Backend User to Frontend User Type if needed
          // Backend returns: { id, name, email, role, tenantId, tenant: {...}, ... }
          // Frontend User type expects: { id, name, role, tenantId, ... }

          // Fix: ensure Tenant is present
          if (!userProfile.tenant) throw new Error("Usuário sem vínculo com empresa (Tenant).");

          // Persist Session
          localStorage.setItem('rd_user', JSON.stringify(userProfile));
          localStorage.setItem('rd_tenant', JSON.stringify(userProfile.tenant));

          onLogin(userProfile, userProfile.tenant);
        } else {
          // This happens if backend returns null (user mismatch)
          throw new Error(`Perfil não encontrado. Supabase ID: ${data.session.user.id} | Verifique se o usuário existe no Prisma.`);
        }
      }
    } catch (err: any) {
      console.error("Login Failed:", err);
      addToast(err.message || 'Falha no login. Verifique suas credenciais.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden transition-colors duration-500">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -left-20 w-96 h-96 bg-indigo-200 dark:bg-indigo-900 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-3xl opacity-30 dark:opacity-20 animate-blob"></div>
        <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-emerald-200 dark:bg-emerald-900 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-3xl opacity-30 dark:opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-200 dark:bg-amber-900 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-3xl opacity-30 dark:opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      <div className="absolute top-6 right-6 z-20">
        <button
          onClick={toggleTheme}
          className="w-10 h-10 rounded-full bg-white/50 dark:bg-slate-800/50 backdrop-blur border border-white dark:border-slate-700 shadow-sm flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors"
        >
          <i className={`lni ${theme === 'light' ? 'lni-night' : 'lni-sun'}`}></i>
        </button>
      </div>

      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl w-full max-w-md p-8 rounded-3xl shadow-2xl border border-white/50 dark:border-slate-700/50 relative z-10 transition-colors duration-300">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-slate-900 to-slate-800 dark:from-indigo-600 dark:to-indigo-800 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-xl shadow-slate-900/20 transform rotate-3 hover:rotate-0 transition-transform duration-300">
            <i className="lni lni-protection text-4xl text-white"></i>
          </div>
          <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tight">ReadyDriver</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-2 font-medium">Plataforma de Prontidão Cognitiva</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">

          {/* Email Input */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 ml-1">Email Corporativo</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <i className="lni lni-envelope text-slate-400 dark:text-slate-500 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors"></i>
              </div>
              <input
                type="email"
                placeholder="seunome@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-all placeholder:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50"
                required
              />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 ml-1">Senha</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <i className="lni lni-lock text-slate-400 dark:text-slate-500 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors"></i>
              </div>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-all placeholder:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50"
                required
              />
            </div>
          </div>

          <Button type="submit" isLoading={isLoading} className="mt-6 shadow-indigo-200 dark:shadow-indigo-900/30 shadow-xl">
            ENTRAR
          </Button>
        </form>

        <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 mt-8 font-medium uppercase tracking-widest">
          Powered by Resultik • V2.2 (Real Auth)
        </p>
      </div>
    </div>
  );
};