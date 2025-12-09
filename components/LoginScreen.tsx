import React, { useState } from 'react';
import { Button } from './Button';
import { User, Tenant, UserRole, TestType, Badge } from '../types';
import { useUI } from '../contexts/UIContext';

interface LoginScreenProps {
  onLogin: (user: User, tenant: Tenant) => void;
}

// Mock Data for Multitenancy Simulation with Settings
const MOCK_TENANTS: Tenant[] = [
  { 
    id: 't1', 
    name: 'Valência Logística', 
    primaryColor: 'indigo',
    settings: {
      requiredTests: [TestType.PVT, TestType.KSS, TestType.VOICE],
      fatigueThreshold: 500,
      blockOnFail: true
    }
  },
  { 
    id: 't2', 
    name: 'Mineração Global', 
    primaryColor: 'emerald',
    settings: {
      requiredTests: [TestType.PVT], // Apenas PVT
      fatigueThreshold: 450,
      blockOnFail: true
    }
  },
  { 
    id: 't3', 
    name: 'Transportes Rápidos', 
    primaryColor: 'orange',
    settings: {
      requiredTests: [TestType.PVT, TestType.CTT, TestType.GONOGO], // Rigoroso
      fatigueThreshold: 400,
      blockOnFail: false
    }
  }
];

// Mock Badges - Ícones Atualizados para versões "Safe" da CDN Free
const MOCK_BADGES: Badge[] = [
    { id: 'b1', icon: 'lni-rocket', name: 'Iniciante', description: 'Primeiro teste realizado' },
    { id: 'b2', icon: 'lni-shield', name: 'Guardião', description: '7 dias sem incidentes' },
    { id: 'b3', icon: 'lni-cup', name: 'Elite', description: 'Reação < 250ms' }
];

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const { theme, toggleTheme } = useUI();
  const [selectedTenantId, setSelectedTenantId] = useState(MOCK_TENANTS[0].id);
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<UserRole>('DRIVER');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate API Call
    setTimeout(() => {
      const tenant = MOCK_TENANTS.find(t => t.id === selectedTenantId)!;
      const user: User = {
        id: `u-${Date.now()}`,
        name: username || (role === 'DRIVER' ? 'Motorista João' : 'Gestor Ana'),
        role: role,
        tenantId: tenant.id,
        // Init Gamification
        level: 3,
        xp: 1250,
        nextLevelXp: 2000,
        badges: MOCK_BADGES,
        streak: 12
      };
      onLogin(user, tenant);
      setIsLoading(false);
    }, 1000);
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
          
          {/* Tenant Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 ml-1">Empresa</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <i className="lni lni-apartment text-slate-400 dark:text-slate-500 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors"></i>
              </div>
              <select 
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="w-full pl-11 pr-10 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl appearance-none font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-all cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50"
              >
                {MOCK_TENANTS.map(t => (
                  <option key={t.id} value={t.id} className="dark:bg-slate-800">{t.name}</option>
                ))}
              </select>
              <i className="lni lni-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"></i>
            </div>
          </div>

          {/* User Role Selector - REDESENHADO */}
          <div>
             <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 ml-1">Perfil de Acesso</label>
             <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setRole('DRIVER')}
                  className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-3 transition-all duration-200 relative overflow-hidden group ${
                    role === 'DRIVER' 
                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-500/10 shadow-md transform scale-[1.02]' 
                    : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800 hover:border-indigo-200 dark:hover:border-slate-600'
                  }`}
                >
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${role === 'DRIVER' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-500'}`}>
                    <i className="lni lni-car text-2xl"></i>
                  </div>
                  <span className={`text-sm font-bold ${role === 'DRIVER' ? 'text-indigo-700 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}>Motorista</span>
                  {role === 'DRIVER' && <div className="absolute top-3 right-3 w-2.5 h-2.5 bg-indigo-600 rounded-full animate-pulse"></div>}
                </button>

                <button
                  type="button"
                  onClick={() => setRole('MANAGER')}
                  className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-3 transition-all duration-200 relative overflow-hidden group ${
                    role === 'MANAGER' 
                    ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-500/10 shadow-md transform scale-[1.02]' 
                    : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800 hover:border-emerald-200 dark:hover:border-slate-600'
                  }`}
                >
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${role === 'MANAGER' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-400 group-hover:bg-emerald-100 group-hover:text-emerald-500'}`}>
                     <i className="lni lni-graph text-2xl"></i>
                  </div>
                  <span className={`text-sm font-bold ${role === 'MANAGER' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>Gestor</span>
                  {role === 'MANAGER' && <div className="absolute top-3 right-3 w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></div>}
                </button>
             </div>
          </div>

          {/* Username Input */}
          <div>
             <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 ml-1">Identificação</label>
             <div className="relative group">
               <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <i className="lni lni-user text-slate-400 dark:text-slate-500 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400 transition-colors"></i>
               </div>
               <input 
                 type="text" 
                 placeholder="Nome ou Matrícula"
                 value={username}
                 onChange={(e) => setUsername(e.target.value)}
                 className="w-full pl-11 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-all placeholder:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50"
               />
             </div>
          </div>

          <Button type="submit" isLoading={isLoading} className="mt-6 shadow-indigo-200 dark:shadow-indigo-900/30 shadow-xl">
            ACESSAR SISTEMA
          </Button>
        </form>
        
        <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 mt-8 font-medium uppercase tracking-widest">
          Powered by Gemini AI • V2.1
        </p>
      </div>
    </div>
  );
};