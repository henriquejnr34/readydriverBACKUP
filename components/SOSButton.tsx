import React, { useState, useEffect } from 'react';

interface SOSButtonProps {
  onTrigger: () => void;
}

export const SOSButton: React.FC<SOSButtonProps> = ({ onTrigger }) => {
  const [active, setActive] = useState(false);
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (active && countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    } else if (active && countdown === 0) {
      onTrigger();
      setActive(false);
      setCountdown(3);
    }
    return () => clearTimeout(timer);
  }, [active, countdown, onTrigger]);

  if (active) {
    return (
      <div className="fixed inset-0 z-50 bg-rose-900/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-white animate-in fade-in duration-200">
        <div className="text-6xl font-black mb-4">{countdown}</div>
        <h2 className="text-2xl font-bold mb-8 text-center">Enviando Alerta de Emergência...</h2>
        <button 
          onClick={() => { setActive(false); setCountdown(3); }}
          className="bg-white text-rose-600 px-8 py-4 rounded-full font-bold text-xl shadow-xl active:scale-95 transition-transform"
        >
          CANCELAR
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setActive(true)}
      className="fixed bottom-6 right-6 h-16 w-16 bg-rose-600 rounded-full shadow-lg shadow-rose-600/40 flex items-center justify-center text-white z-40 hover:bg-rose-700 active:scale-90 transition-all"
      aria-label="Botão SOS"
    >
      <i className="lni lni-ambulance text-3xl"></i>
    </button>
  );
};