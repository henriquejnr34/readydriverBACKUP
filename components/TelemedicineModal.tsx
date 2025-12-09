import React, { useState, useEffect } from 'react';
import { DriverProfile } from '../types';
import { Button } from './Button';

interface TelemedicineModalProps {
  driver: DriverProfile;
  onClose: () => void;
}

export const TelemedicineModal: React.FC<TelemedicineModalProps> = ({ driver, onClose }) => {
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'ended'>('connecting');
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setConnectionStatus('connected'), 1500);
    return () => clearTimeout(t1);
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (connectionStatus === 'connected') {
      interval = setInterval(() => setTimer(t => t + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [connectionStatus]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-800 w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[80vh]">
        
        {/* Header */}
        <div className="bg-slate-900 p-4 flex justify-between items-center border-b border-slate-700">
          <div className="flex items-center gap-3">
             <div className="w-3 h-3 rounded-full bg-rose-500 animate-pulse"></div>
             <span className="text-white font-bold">Telemedicina de Urgência</span>
          </div>
          <div className="text-slate-400 font-mono">{formatTime(timer)}</div>
        </div>

        {/* Main Video Area */}
        <div className="flex-1 relative bg-black flex items-center justify-center">
           {connectionStatus === 'connecting' && (
             <div className="text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-rose-500 border-white/20 mx-auto mb-4"></div>
                <p className="text-white font-medium">Conectando com {driver.name}...</p>
             </div>
           )}
           
           {connectionStatus === 'connected' && (
             <>
               <div className="absolute inset-0 flex items-center justify-center">
                  <i className="lni lni-user text-9xl text-slate-700 opacity-50"></i>
                  <p className="absolute bottom-10 text-white/50">Câmera do Motorista (Simulação)</p>
               </div>
               
               {/* Doctor PiP */}
               <div className="absolute top-4 right-4 w-48 h-36 bg-slate-700 rounded-lg border-2 border-slate-600 shadow-xl flex items-center justify-center">
                  <span className="text-xs text-white">Sua Câmera</span>
               </div>
             </>
           )}
        </div>

        {/* Controls */}
        <div className="bg-slate-900 p-6 flex justify-center items-center gap-6">
           <button className="w-14 h-14 rounded-full bg-slate-700 text-white hover:bg-slate-600 flex items-center justify-center transition-colors">
              <i className="lni lni-mic"></i>
           </button>
           <button className="w-14 h-14 rounded-full bg-slate-700 text-white hover:bg-slate-600 flex items-center justify-center transition-colors">
              <i className="lni lni-video"></i>
           </button>
           <button 
             onClick={onClose}
             className="w-20 h-20 rounded-full bg-rose-600 text-white hover:bg-rose-700 flex items-center justify-center shadow-lg shadow-rose-600/30 active:scale-95 transition-all"
           >
              <i className="lni lni-phone text-3xl"></i>
           </button>
           <button className="w-14 h-14 rounded-full bg-slate-700 text-white hover:bg-slate-600 flex items-center justify-center transition-colors">
              <i className="lni lni-files"></i>
           </button>
        </div>

      </div>
    </div>
  );
};