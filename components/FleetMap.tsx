import React from 'react';
import { DriverProfile, ReadinessStatus } from '../types';

interface FleetMapProps {
  drivers: DriverProfile[];
  onSelectDriver: (driver: DriverProfile) => void;
}

export const FleetMap: React.FC<FleetMapProps> = ({ drivers, onSelectDriver }) => {
  // Mock de Mapa Estilizado (Dark Mode Tech)
  
  return (
    <div className="relative w-full h-[600px] bg-slate-900 rounded-3xl overflow-hidden shadow-2xl group border border-slate-800">
      
      {/* Grid Pattern Background */}
      <div className="absolute inset-0 opacity-20" 
           style={{ 
             backgroundImage: 'linear-gradient(#475569 1px, transparent 1px), linear-gradient(90deg, #475569 1px, transparent 1px)', 
             backgroundSize: '50px 50px' 
           }}>
      </div>
      
      {/* Radar Scan Effect */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 animate-[spin_4s_linear_infinite] pointer-events-none" style={{ width: '200%', height: '200%', left: '-50%', top: '-50%' }}></div>

      {/* Abstract Map Shapes (Landmasses) */}
      <svg className="absolute inset-0 w-full h-full text-slate-800 pointer-events-none" fill="currentColor">
         <path d="M0,0 H1000 V1000 H0 Z" fill="#0f172a" />
         <path d="M100,100 Q300,50 500,150 T900,100 V400 Q800,450 600,350 T200,500 H100 Z" fill="#1e293b" />
         <path d="M50,600 Q200,550 400,650 T800,600 V900 H50 Z" fill="#1e293b" />
      </svg>

      {/* City Markers (Static) */}
      <div className="absolute top-[30%] left-[40%] w-2 h-2 bg-slate-600 rounded-full"></div>
      <div className="absolute top-[70%] left-[20%] w-2 h-2 bg-slate-600 rounded-full"></div>
      <div className="absolute top-[20%] left-[80%] w-2 h-2 bg-slate-600 rounded-full"></div>

      {/* Drivers Markers */}
      {drivers.map(driver => {
        if (!driver.lat || !driver.lng) return null;
        
        let colorClass = 'bg-slate-400 border-slate-200';
        let glowClass = 'shadow-slate-500/50';
        
        if (driver.status === ReadinessStatus.FIT) {
            colorClass = 'bg-emerald-500 border-emerald-300';
            glowClass = 'shadow-emerald-500/50';
        }
        if (driver.status === ReadinessStatus.WARNING) {
            colorClass = 'bg-amber-500 border-amber-300';
            glowClass = 'shadow-amber-500/50';
        }
        if (driver.status === ReadinessStatus.UNFIT) {
            colorClass = 'bg-rose-500 border-rose-300';
            glowClass = 'shadow-rose-500/50';
        }
        if (driver.status === ReadinessStatus.PAUSED) {
            colorClass = 'bg-indigo-500 border-indigo-300';
            glowClass = 'shadow-indigo-500/50';
        }

        return (
          <div 
            key={driver.id}
            onClick={() => onSelectDriver(driver)}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group/marker z-20 hover:z-50 transition-all duration-300"
            style={{ left: `${driver.lng}%`, top: `${driver.lat}%` }}
          >
            {/* Pulsing Aura for Alert/Warning */}
            {(driver.status === ReadinessStatus.UNFIT || driver.status === ReadinessStatus.WARNING) && (
                <div className={`absolute -inset-4 rounded-full opacity-30 animate-ping ${colorClass.split(' ')[0]}`}></div>
            )}
            
            {/* Pin Body */}
            <div className={`w-5 h-5 rounded-full border-2 shadow-[0_0_15px] ${glowClass} ${colorClass} relative z-10 transition-transform group-hover/marker:scale-125`}>
                {/* Center Dot */}
                <div className="absolute inset-0 m-auto w-1.5 h-1.5 bg-white rounded-full"></div>
            </div>
            
            {/* Info Tooltip */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 bg-white/90 backdrop-blur-md p-3 rounded-xl shadow-xl opacity-0 group-hover/marker:opacity-100 transition-all transform translate-y-2 group-hover/marker:translate-y-0 pointer-events-none min-w-[140px] border border-white/50 text-center">
               <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center text-white text-xs font-bold mb-2 ${colorClass.split(' ')[0]}`}>
                   {driver.name.charAt(0)}
               </div>
               <p className="text-xs font-bold text-slate-900">{driver.name}</p>
               <p className="text-[10px] text-slate-500 font-mono mb-1">{driver.vehiclePlate}</p>
               <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 ${
                   driver.status === ReadinessStatus.FIT ? 'text-emerald-600' :
                   driver.status === ReadinessStatus.UNFIT ? 'text-rose-600' : 'text-amber-600'
               }`}>
                   {driver.status}
               </span>
               {/* Arrow */}
               <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white/90 rotate-45"></div>
            </div>
          </div>
        );
      })}

      {/* Map Controls (Visual Only) */}
      <div className="absolute bottom-6 right-6 flex flex-col gap-2">
         <button className="w-10 h-10 bg-slate-800 text-white rounded-xl shadow-lg border border-slate-700 hover:bg-slate-700 flex items-center justify-center">
            <i className="lni lni-plus"></i>
         </button>
         <button className="w-10 h-10 bg-slate-800 text-white rounded-xl shadow-lg border border-slate-700 hover:bg-slate-700 flex items-center justify-center">
            <i className="lni lni-minus"></i>
         </button>
         <button className="w-10 h-10 bg-slate-800 text-white rounded-xl shadow-lg border border-slate-700 hover:bg-slate-700 flex items-center justify-center mt-2">
            <i className="lni lni-target"></i>
         </button>
      </div>

      <div className="absolute top-6 left-6 bg-slate-900/80 backdrop-blur border border-slate-700 p-3 rounded-xl shadow-lg">
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2">Legenda</p>
        <div className="space-y-2">
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px] shadow-emerald-500/50"></div>
                <span className="text-xs text-slate-300">Apto</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-500 shadow-[0_0_8px] shadow-amber-500/50"></div>
                <span className="text-xs text-slate-300">Atenção</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px] shadow-rose-500/50"></div>
                <span className="text-xs text-slate-300">Inapto</span>
            </div>
        </div>
      </div>
    </div>
  );
};