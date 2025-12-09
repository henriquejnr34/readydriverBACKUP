import React, { useState, useEffect } from 'react';

export const SleepScheduler: React.FC = () => {
  // Default: Next shift tomorrow at 06:00 AM
  const getTomorrowSixAM = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(6, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  };

  const [shiftStart, setShiftStart] = useState(getTomorrowSixAM());
  const [bedTime, setBedTime] = useState<Date | null>(null);

  useEffect(() => {
    if (shiftStart) {
      const start = new Date(shiftStart);
      // Logic: 8 hours sleep + 1 hour preparation/commute before shift
      const sleepNeeded = new Date(start.getTime() - (9 * 60 * 60 * 1000));
      setBedTime(sleepNeeded);
    }
  }, [shiftStart]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 transition-colors">
      <div className="flex items-center gap-2 mb-4">
        <i className="lni lni-night text-indigo-600 dark:text-indigo-400"></i>
        <h3 className="font-bold text-slate-800 dark:text-white text-sm">Planejamento de Sono</h3>
      </div>
      
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">Início da Próxima Jornada</label>
          <input 
            type="datetime-local" 
            value={shiftStart}
            onChange={(e) => setShiftStart(e.target.value)}
            className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        {bedTime && (
          <div className="bg-indigo-50 dark:bg-indigo-900/30 rounded-xl p-3 flex items-center justify-between border border-indigo-100 dark:border-indigo-800">
             <div>
               <p className="text-xs text-indigo-800 dark:text-indigo-200 font-bold mb-1">Hora de Dormir Sugerida</p>
               <p className="text-lg font-black text-indigo-600 dark:text-indigo-300">
                 {bedTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                 <span className="text-xs font-normal text-indigo-400 dark:text-indigo-500 ml-1">
                   ({bedTime.getDate() === new Date().getDate() ? 'Hoje' : 'Amanhã'})
                 </span>
               </p>
             </div>
             <div className="w-10 h-10 bg-white dark:bg-indigo-800 rounded-full flex items-center justify-center shadow-sm">
               <i className="lni lni-alarm-clock text-indigo-500 dark:text-indigo-300"></i>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};