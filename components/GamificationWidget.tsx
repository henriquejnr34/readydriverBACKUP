import React from 'react';
import { User } from '../types';

interface Props {
  user: User;
}

export const GamificationWidget: React.FC<Props> = ({ user }) => {
  const progressPercent = Math.min(100, (user.xp / user.nextLevelXp) * 100);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 relative overflow-hidden transition-colors">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-50 dark:bg-yellow-900/10 rounded-full -mr-10 -mt-10 opacity-50"></div>
      
      <div className="flex items-center gap-4 relative z-10">
        <div className="relative">
             <div className="w-16 h-16 rounded-full border-4 border-indigo-100 dark:border-indigo-900/50 flex items-center justify-center bg-white dark:bg-slate-800 shadow-sm">
                 <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{user.level}</span>
             </div>
             <div className="absolute -bottom-2 -right-2 bg-indigo-600 dark:bg-indigo-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold shadow-sm">
                NÍVEL
             </div>
        </div>
        
        <div className="flex-1">
           <div className="flex justify-between items-end mb-1">
              <h3 className="font-bold text-slate-800 dark:text-white">Safety Score</h3>
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500">{user.xp} / {user.nextLevelXp} XP</span>
           </div>
           <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                style={{ width: `${progressPercent}%` }}
              ></div>
           </div>
           <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-1">
             <i className="lni lni-fire text-orange-500"></i>
             <span className="font-bold text-slate-600 dark:text-slate-300">{user.streak} dias</span> sem incidentes
           </p>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-50 dark:border-slate-800 flex gap-2 overflow-x-auto pb-1 relative z-10 no-scrollbar">
         {user.badges.map((badge, index) => {
             // Logic to give different colors based on badge index (simulating rarity)
             const gradientClass = index === 0 
                ? 'from-amber-100 to-amber-200 dark:from-amber-800 dark:to-amber-700 text-amber-600 dark:text-amber-100 border-amber-200 dark:border-amber-700'  // Bronze/Goldish
                : index === 1 
                    ? 'from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600 text-slate-600 dark:text-slate-200 border-slate-200 dark:border-slate-600' // Silver
                    : 'from-cyan-100 to-cyan-200 dark:from-cyan-800 dark:to-cyan-700 text-cyan-600 dark:text-cyan-100 border-cyan-200 dark:border-cyan-700';   // Diamond/Rare

             return (
                 <div key={badge.id} className="flex-shrink-0 flex flex-col items-center gap-1.5 w-16 group cursor-pointer" title={badge.description}>
                    <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${gradientClass} border flex items-center justify-center text-lg shadow-sm transition-transform group-hover:scale-110 group-hover:shadow-md`}>
                        <i className={`lni ${badge.icon} drop-shadow-sm`}></i>
                    </div>
                    <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 truncate w-full text-center group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{badge.name}</span>
                 </div>
             );
         })}
         
         {/* Placeholder for next badge */}
         <div className="flex-shrink-0 flex flex-col items-center gap-1.5 w-16 opacity-40 grayscale">
            <div className="w-11 h-11 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-600 border-dashed">
                <i className="lni lni-lock"></i>
            </div>
            <span className="text-[9px] font-bold text-slate-500 dark:text-slate-500">Próximo</span>
         </div>
      </div>
    </div>
  );
};