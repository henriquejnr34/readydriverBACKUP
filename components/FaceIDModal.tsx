import React, { useEffect, useRef, useState } from 'react';
import { Button } from './Button';

interface FaceIDModalProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const FaceIDModal: React.FC<FaceIDModalProps> = ({ onSuccess, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<'scanning' | 'success' | 'error'>('scanning');
  const [msg, setMsg] = useState('Centralize o rosto...');

  useEffect(() => {
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        
        // Simular processo de validação
        setTimeout(() => setMsg("Verificando vivacidade..."), 1500);
        setTimeout(() => setMsg("Validando biometria..."), 3000);
        setTimeout(() => {
            setStatus('success');
            setMsg("Identidade Confirmada");
            // Auto close after success
            setTimeout(() => {
                stream?.getTracks().forEach(track => track.stop());
                onSuccess();
            }, 1000);
        }, 4500);

      } catch (err) {
        console.error("Camera error:", err);
        setStatus('error');
        setMsg("Erro ao acessar câmera. Verifique permissões.");
      }
    };

    startCamera();

    return () => {
      if (stream) stream.getTracks().forEach(track => track.stop());
    };
  }, [onSuccess]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md bg-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col items-center">
        <h2 className="text-xl font-bold text-white mb-6">Validação de Identidade</h2>
        
        <div className="relative w-64 h-64 rounded-full overflow-hidden border-4 border-slate-700 bg-black mb-6">
            <video 
                ref={videoRef} 
                autoPlay 
                muted 
                playsInline 
                className={`w-full h-full object-cover ${status === 'scanning' ? 'opacity-80' : 'opacity-100'}`}
            />
            
            {/* Overlay Scanner Animation */}
            {status === 'scanning' && (
                <div className="absolute inset-0 border-4 border-emerald-500/50 rounded-full animate-pulse">
                    <div className="w-full h-1 bg-emerald-400 absolute top-0 animate-[scan_2s_ease-in-out_infinite]"></div>
                </div>
            )}

            {status === 'success' && (
                <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
                    <i className="lni lni-checkmark-circle text-6xl text-emerald-400"></i>
                </div>
            )}
        </div>

        <p className={`text-center font-mono font-bold mb-8 ${
            status === 'success' ? 'text-emerald-400' : 
            status === 'error' ? 'text-rose-400' : 'text-slate-300'
        }`}>
            {msg}
        </p>

        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
      </div>

      <style>{`
        @keyframes scan {
            0% { top: 0; opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { top: 100%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};