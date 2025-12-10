import React, { useEffect, useState } from 'react';
import { DriverProfile } from '../types';

interface TelemedicineModalProps {
  driver: DriverProfile;
  callId: string | null;
  onClose: () => void;
}

export const TelemedicineModal: React.FC<TelemedicineModalProps> = ({ driver, callId, onClose }) => {
  const [loading, setLoading] = useState(true);

  // Use Call ID for room if available, otherwise fallback (or wait)
  // We add config params to skip prejoin page and set name
  const roomName = callId ? `ReadyDriver-Call-${callId}` : `ReadyDriver-Init-${driver.id}`;
  const meetingUrl = `https://meet.jit.si/${roomName}#userInfo.displayName="Gestor"&config.prejoinPageEnabled=false&config.startWithAudioMuted=false&config.startWithVideoMuted=false&config.disableDeepLinking=true`;

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-5xl h-[80vh] rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-300">

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-900/20 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <i className="lni lni-ambulance text-xl"></i>
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-800 dark:text-white">Telemedicina de Emergência</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-bold">
                Conectando com <span className="text-indigo-600 dark:text-indigo-400">{driver.name}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors flex items-center justify-center"
          >
            <i className="lni lni-close text-lg"></i>
          </button>
        </div>

        {/* Video Area */}
        <div className="flex-1 bg-black relative group">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center z-0">
              <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-white font-bold opacity-70 animate-pulse">Estabelecendo conexão segura...</p>
              </div>
            </div>
          )}

          <iframe
            src={meetingUrl}
            title="Jitsi Meet"
            className="w-full h-full relative z-10"
            allow="camera; microphone; display-capture; autoplay"
            onLoad={() => setLoading(false)}
          />
        </div>

        {/* Footer Controls */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <div className="text-xs font-mono text-slate-400">
            Protocolo: {roomName}
          </div>
          <button
            onClick={onClose}
            className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-6 rounded-xl transition-all shadow-lg shadow-rose-600/20 flex items-center gap-2"
          >
            <i className="lni lni-phone"></i>
            Encerrar Chamada
          </button>
        </div>
      </div>
    </div>
  );
};