import React, { useState, useRef, useEffect } from 'react';
import { VoiceResult, TestType } from '../types';
import { Button } from './Button';

interface Props { onComplete: (res: VoiceResult) => void; onCancel: () => void; }

export const VoiceTest: React.FC<Props> = ({ onComplete, onCancel }) => {
  const [state, setState] = useState<'intro' | 'recording' | 'processing' | 'done'>('intro');
  const [timeLeft, setTimeLeft] = useState(5);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const volumeSamplesRef = useRef<number[]>([]);

  // Phrase to read
  const PHRASE = "Estou iniciando minha jornada com atenção e segurança total.";

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Setup Web Audio API for Analysis
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      analyser.fftSize = 256;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      dataArrayRef.current = dataArray;
      volumeSamplesRef.current = [];

      // Setup MediaRecorder
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        if (audioCtx.state !== 'closed') {
          audioCtx.close();
        }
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

      // Analyze Loop
      analyzeLoop();

    } catch (err) {
      console.error("Mic Error:", err);
      alert("Erro ao acessar microfone.");
      onCancel();
    }
  };

  const analyzeLoop = () => {
    if (state === 'done' || !analyserRef.current || !dataArrayRef.current) return;

    const analyser = analyserRef.current;
    const dataArray = dataArrayRef.current;

    analyser.getByteFrequencyData(dataArray);

    // Calculate Average Volume for this frame
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    const avg = sum / dataArray.length;
    volumeSamplesRef.current.push(avg);

    if (mediaRecorderRef.current?.state === 'recording') {
      requestAnimationFrame(analyzeLoop);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setState('processing');
    }
  };

  const processAudio = () => {
    // Process Samples to get metrics
    const samples = volumeSamplesRef.current;
    if (samples.length === 0) {
      // Fallback if no audio processed
      onComplete({
        testType: TestType.VOICE,
        timestamp: new Date().toISOString(),
        speechDuration: 0,
        pauseCount: 0,
        monotoneScore: 0
      });
      return;
    }

    // 1. Duration (approx based on samples collected approx 60fps? Or just use fixed 5s)
    // Use fixed 5s for the snippet duration
    const duration = 5.0;

    // 2. Pause Count (Silence Threshold)
    const silenceThreshold = 10; // 0-255
    let pauseCount = 0;
    let inPause = false;

    samples.forEach(vol => {
      if (vol < silenceThreshold) {
        if (!inPause) {
          inPause = true;
          pauseCount++;
        }
      } else {
        inPause = false;
      }
    });

    // 3. Monotone Score (Variance of Volume)
    // Filter out silence
    const speechSamples = samples.filter(s => s >= silenceThreshold);
    let monotoneScore = 0;

    if (speechSamples.length > 0) {
      const avgVol = speechSamples.reduce((a, b) => a + b, 0) / speechSamples.length;
      const variance = speechSamples.reduce((a, b) => a + Math.pow(b - avgVol, 2), 0) / speechSamples.length;
      const stdDev = Math.sqrt(variance);

      // Lower StdDev = Higher Monotony
      // Mapping: StdDev 0 -> 100 Monotony, StdDev 50 -> 0 Monotony
      // Cap at 100
      monotoneScore = Math.max(0, 100 - (stdDev * 2));
    } else {
      monotoneScore = 100; // All silence is monotone
    }

    setTimeout(() => {
      const result: VoiceResult = {
        testType: TestType.VOICE,
        timestamp: new Date().toISOString(),
        speechDuration: duration,
        pauseCount: pauseCount,
        monotoneScore: Math.round(monotoneScore)
      };

      onComplete(result);
    }, 1500); // Fake processing delay for UX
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
          {/* Visualizer based on volume? Or just animation */}
          <div className="w-full flex justify-center gap-1">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="w-3 bg-white rounded-full animate-bounce" style={{ height: '30px', animationDelay: `${i * 0.1}s` }}></div>
            ))}
          </div>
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