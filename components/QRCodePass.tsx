import React, { useEffect, useState } from 'react';
import { User } from '../types';
import { Button } from './Button';

interface Props {
  user: User;
  onClose: () => void;
}

export const QRCodePass: React.FC<Props> = ({ user, onClose }) => {
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes validity
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    // Generate QR Code URL using a public API for demo purposes
    // In production, this would be generated locally or securely by backend
    const tokenData = JSON.stringify({
        uid: user.id,
        ts: Date.now(),
        valid: true,
        hash: 'abc-secret-hash'
    });
    setQrUrl(`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(tokenData)}&color=0f172a`);

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
            clearInterval(timer);
            onClose(); // Auto close on expire
            return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [user, onClose]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/95 flex items-center justify-center p-6 animate-in zoom-in-95 duration-200">
       <div className="bg-white w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl relative">
          <div className="bg-emerald-500 p-6 text-center text-white pb-12">
             <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
                <i className="lni lni-checkmark text-3xl"></i>
             </div>
             <h2 className="text-xl font-bold">Acesso Liberado</h2>
             <p className="text-emerald-100 text-sm">Prontidão Verificada</p>
          </div>

          <div className="px-8 -mt-8">
             <div className="bg-white rounded-2xl shadow-lg p-6 flex flex-col items-center border border-slate-100">
                <div className="w-48 h-48 bg-slate-50 mb-4 rounded-xl overflow-hidden">
                   {qrUrl ? <img src={qrUrl} alt="QR Code" className="w-full h-full object-contain mix-blend-multiply" /> : <div className="w-full h-full animate-pulse bg-slate-200"></div>}
                </div>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Válido por</p>
                <p className="text-2xl font-mono font-black text-slate-800 animate-pulse">{formatTime(timeLeft)}</p>
             </div>
          </div>

          <div className="p-6 text-center">
             <p className="font-bold text-slate-800 text-lg">{user.name}</p>
             <p className="text-slate-500 text-sm mb-6">ID: {user.id.slice(0, 8)}</p>
             <Button onClick={onClose} variant="secondary">Fechar Passe</Button>
          </div>
          
          {/* Animated border for validity */}
          <div className="absolute inset-0 border-8 border-emerald-500 rounded-3xl pointer-events-none opacity-20"></div>
       </div>
    </div>
  );
};