import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';
export type Theme = 'light' | 'dark';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface UIContextData {
  addToast: (message: string, type?: ToastType) => void;
  theme: Theme;
  toggleTheme: () => void;
}

const UIContext = createContext<UIContextData>({} as UIContextData);

export const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [theme, setTheme] = useState<Theme>('light');

  // Initialize theme from localStorage
  useEffect(() => {
    if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setTheme('dark');
      document.documentElement.classList.add('dark');
    } else {
      setTheme('light');
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      const newTheme = prev === 'light' ? 'dark' : 'light';
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
        localStorage.theme = 'dark';
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.theme = 'light';
      }
      return newTheme;
    });
  }, []);

  const addToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto remove after 3 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4000);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  return (
    <UIContext.Provider value={{ addToast, theme, toggleTheme }}>
      {children}
      {/* Toast Container Layer */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto min-w-[300px] max-w-sm p-4 rounded-xl shadow-2xl border-l-4 transform transition-all animate-in slide-in-from-right-full duration-300 flex items-center justify-between bg-white dark:bg-slate-800 dark:text-white
              ${toast.type === 'success' ? 'border-emerald-500' : ''}
              ${toast.type === 'error' ? 'border-rose-500' : ''}
              ${toast.type === 'warning' ? 'border-amber-500' : ''}
              ${toast.type === 'info' ? 'border-indigo-500' : ''}
            `}
          >
            <div className="flex items-center gap-3">
               <div className={`
                 w-6 h-6 rounded-full flex items-center justify-center
                 ${toast.type === 'success' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400' : ''}
                 ${toast.type === 'error' ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400' : ''}
                 ${toast.type === 'warning' ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400' : ''}
                 ${toast.type === 'info' ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400' : ''}
               `}>
                 <i className={`lni 
                   ${toast.type === 'success' ? 'lni-checkmark' : ''}
                   ${toast.type === 'error' ? 'lni-close' : ''}
                   ${toast.type === 'warning' ? 'lni-warning' : ''}
                   ${toast.type === 'info' ? 'lni-bullhorn' : ''}
                 `}></i>
               </div>
               <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{toast.message}</p>
            </div>
            <button onClick={() => removeToast(toast.id)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
              <i className="lni lni-close"></i>
            </button>
          </div>
        ))}
      </div>
    </UIContext.Provider>
  );
};

export const useUI = () => useContext(UIContext);