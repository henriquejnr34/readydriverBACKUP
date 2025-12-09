import React, { useState, useRef, useEffect } from 'react';
import { VoiceResult, TestType } from '../types';
import { Button } from './Button';

interface Props { onComplete: (res: VoiceResult) => void; onCancel: () => void; }

export const VoiceTest: React.FC<Props> = ({ onComplete, onCancel }) => {
  const [state, setState] = useState<'intro' | 'recording' | 'processing' | 'done'>('intro');
  const [timeLeft, setTimeLeft] = useState(5);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  
  // Mock Phrase
  const PHRASE = "Estou iniciando minha jornada com atenção e segurança total.";

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        processAudio();
      };

      mediaRecorder.start();
      setState('recording');
      
      // Timer 5s
      let t = 5;
      const interval = setInterval(() => {
          t--;
          setTimeLeft(t);
          if (t <= 0) {
              clearInterval(interval);
              stopRecording();
          }
      }, 1000);

    } catch (err) {
      console.error("Mic Error:", err);
      alert("Erro ao acessar microfone.");
      onCancel();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        setState('processing');
    }
  };

  const processAudio = () => {
     // Mock Analysis Logic (In real app, send Blob to backend API)
     setTimeout(() => {
        const mockDuration = 4.5 + (Math.random() * 2); // 4.5s to 6.5s
        const mockPauses = Math.floor(Math.random() * 3);
        const mockMonotone = Math.floor(Math.random() * 60);

        const result: VoiceResult = {
            testType: TestType.VOICE,
            timestamp: new Date().toISOString(),
            speechDuration: parseFloat(mockDuration.toFixed(2)),
            pauseCount: mockPauses,
            monotoneScore: mockMonotone
        };

        onComplete(result);
     }, 2000);
  };

  if (state === 'intro') {
    return (
      <div className="flex flex-col h-full p-6 bg-slate-900 text-white justify-center text-center">
        <h2 className="text-2xl font-bold mb-4">Análise Vocal</h2>
        <p className="mb-8 text-slate-300">Leia a frase abaixo em voz alta e clara:</p>
        
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 mb-8">
            <p className="text-lg font-bold italic text-emerald-400">"{PHRASE}"</p>
        </div>

        <Button onClick={startRecording}>
            <i className="lni lni-mic mr-2"></i> GRAVAR
        </Button>
        <Button variant="ghost" onClick={onCancel} className="mt-4">Cancelar</Button>
      </div>
    );
  }

  if (state === 'recording') {
     return (
        <div className="flex flex-col h-full bg-rose-600 text-white items-center justify-center p-6">
            <div className="w-32 h-32 rounded-full border-4 border-white flex items-center justify-center mb-8 animate-pulse">
                <i className="lni lni-mic text-5xl"></i>
            </div>
            <h2 className="text-4xl font-black mb-4">{timeLeft}s</h2>
            <p className="font-bold opacity-90">Gravando...</p>
            <div className="mt-8 flex gap-1 h-8 items-end">
                {/* Fake Waveform */}
                {[...Array(10)].map((_,i) => (
                    <div key={i} className="w-2 bg-white rounded-full animate-[bounce_1s_infinite]" style={{ height: `${Math.random() * 100}%`, animationDelay: `${i*0.1}s` }}></div>
                ))}
            </div>
        </div>
     );
  }

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-emerald-500 border-white/10 mb-6"></div>
        <p>Analisando biomarcadores...</p>
        <p className="text-xs text-slate-500 mt-2">Tom, Pausas, Cadência</p>
    </div>
  );
};