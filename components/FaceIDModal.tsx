import React, { useEffect, useRef, useState } from 'react';
import { Button } from './Button';
import { faceService } from '../services/faceService';
import { User } from '../types';

interface FaceIDModalProps {
  currentUser: User | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export const FaceIDModal: React.FC<FaceIDModalProps> = ({ currentUser, onSuccess, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<'loading' | 'scanning' | 'registering' | 'verifying' | 'success' | 'error' | 'spoof'>('loading');
  const [msg, setMsg] = useState('Conectando ao servidor seguro...');
  const [debugInfo, setDebugInfo] = useState('');
  const streamRef = useRef<MediaStream | null>(null);
  const processingRef = useRef(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const attemptCount = useRef(0);

  useEffect(() => {
    if (videoRef.current) {
      if (status === 'verifying' || status === 'registering') {
        videoRef.current.pause();
      } else if ((status === 'scanning' || status === 'error') && videoRef.current.paused) {
        videoRef.current.play().catch(() => { });
      }
    }
  }, [status]);

  useEffect(() => {
    const init = async () => {
      await faceService.loadModels();
      startCamera();
    };
    init();
    return () => {
      stopCamera();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 480 } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          setStatus('scanning');
          setMsg('Posicione o rosto para validação');
          // Allow camera to stabilize before starting scan
          setTimeout(startScanning, 1000);
        };
      }
    } catch (err) {
      console.error(err);
      setStatus('error');
      setMsg('Erro ao acessar câmera.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  };

  const captureFrame = async (): Promise<Blob | null> => {
    if (!videoRef.current) return null;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(videoRef.current, 0, 0);
    return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
  };

  const startScanning = () => {
    intervalRef.current = setInterval(async () => {
      if (processingRef.current || !currentUser || status === 'success') return;

      processingRef.current = true;

      try {
        const blob = await captureFrame();
        if (!blob) {
          processingRef.current = false;
          return;
        }

        // Strategy: 1. Try Local, 2. Try Cloud

        // 1. Local Check
        setStatus('verifying'); // Shows scanner animation
        setMsg("⚡ Validando no dispositivo...");

        const localResult = await faceService.verifyLocal(currentUser.id, blob);

        if (localResult && localResult.match) {
          setStatus('success');
          setMsg(localResult.message);
          if (intervalRef.current) clearInterval(intervalRef.current);
          setTimeout(onSuccess, 1000);
          return;
        }

        // 2. Cloud Check (Fallback)
        setMsg("☁️ Validando na nuvem (Seguro)...");
        const cloudResult = await faceService.verifyCloud(currentUser.id, blob);

        if (cloudResult.match) {
          setStatus('success');
          setMsg(cloudResult.message);
          if (intervalRef.current) clearInterval(intervalRef.current);
          setTimeout(onSuccess, 1000);
        } else {
          // If it failed because "No biometric registered", we should register.
          if (cloudResult.message.includes('Nenhuma biometria') || cloudResult.message.includes('No user found')) {
            setStatus('registering');
            setMsg("Cadastrando sua biometria...");
            const regResult = await faceService.registerFace(currentUser.id, blob);
            if (regResult.success) {
              setStatus('success');
              setMsg("Cadastro realizado com sucesso!");
              if (intervalRef.current) clearInterval(intervalRef.current);
              setTimeout(onSuccess, 1000);
            } else {
              setMsg("Falha ao cadastrar. Tente novamente.");
            }
          } else {
            // Just a mismatch or bad frame
            setStatus('scanning');
            setMsg("Rosto não reconhecido. Tente novamente.");
            setDebugInfo(`Info: ${cloudResult.message}`);
            attemptCount.current++;
          }
        }

      } catch (e) {
        console.error(e);
        setStatus('error');
      } finally {
        processingRef.current = false;
      }
    }, 3000); // Check every 3s to save resources
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
      <div className="w-full max-w-md bg-slate-800 rounded-3xl p-8 shadow-2xl flex flex-col items-center border border-slate-700">
        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <i className="lni lni-protection text-emerald-500"></i>
          Validação Segura (Cloud)
        </h2>

        <div className="relative w-64 h-64 rounded-full overflow-hidden border-4 border-slate-900 shadow-inner bg-black mb-8 group">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`w-full h-full object-cover transform transition-all duration-500 scale-x-[-1] ${status === 'success' ? 'scale-110 blur-sm' : ''}`}
          />

          {/* Face Guide Overlay */}
          <div className="absolute inset-0 pointer-events-none opacity-50">
            <svg viewBox="0 0 100 100" className="w-full h-full stroke-emerald-500/50 stroke-[0.5] fill-none">
              <path d="M 30 20 Q 50 10 70 20 Q 90 40 70 80 Q 50 90 30 80 Q 10 40 30 20" />
            </svg>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-4 bg-emerald-500/50"></div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0.5 h-4 bg-emerald-500/50"></div>
          </div>

          {status === 'loading' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
            </div>
          )}

          {(status === 'scanning' || status === 'verifying' || status === 'registering') && (
            <div className="absolute inset-0 border-4 border-emerald-500/30 rounded-full">
              <div className="w-full h-1 bg-emerald-400/80 absolute top-0 shadow-[0_0_15px_rgba(52,211,153,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>
            </div>
          )}

          {status === 'success' && (
            <div className="absolute inset-0 flex items-center justify-center bg-emerald-500/80 animate-in zoom-in duration-300">
              <i className="lni lni-checkmark text-6xl text-white font-bold"></i>
            </div>
          )}
        </div>

        <div className="h-16 flex flex-col items-center justify-center">
          <p className={`text-center font-bold text-lg transition-colors duration-300 ${status === 'success' ? 'text-emerald-400' :
            status === 'error' ? 'text-rose-400' :
              status === 'registering' ? 'text-blue-400' : 'text-slate-300'
            }`}>
            {msg}
          </p>
          <p className="text-xs text-slate-500 font-mono mt-1">{debugInfo}</p>
        </div>

        <div className="mt-4">
          <Button variant="ghost" onClick={onCancel} className="text-slate-400 hover:text-white">
            Cancelar Validação
          </Button>
        </div>
      </div>

      <style>{`
        @keyframes scan {
            0% { top: 0; opacity: 0; }
            100% { top: 100%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};