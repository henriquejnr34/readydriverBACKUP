import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PVTResult, TestType } from '../types';
import { Button } from './Button';

interface PVTTestProps {
  onComplete: (result: PVTResult) => void;
  onCancel: () => void;
}

type TestState = 'intro' | 'waiting' | 'stimulus' | 'feedback' | 'finished';

const TOTAL_TRIALS = 5; // Simplified for demo, usually 3-5 mins

export const PVTTest: React.FC<PVTTestProps> = ({ onComplete, onCancel }) => {
  const [state, setState] = useState<TestState>('intro');
  const [trialCount, setTrialCount] = useState(0);
  const [reactionTime, setReactionTime] = useState<number | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  
  const resultsRef = useRef<number[]>([]);
  const falseStartsRef = useRef(0);
  const lapsesRef = useRef(0);
  const startTimeRef = useRef<number>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startTrial = useCallback(() => {
    setState('waiting');
    setReactionTime(null);
    
    // Random delay between 2000ms and 5000ms
    const delay = Math.floor(Math.random() * 3000) + 2000;
    
    timeoutRef.current = setTimeout(() => {
      startTimeRef.current = performance.now();
      setState('stimulus');
    }, delay);
  }, []);

  const handleTouch = () => {
    if (state === 'waiting') {
      // False start
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      falseStartsRef.current += 1;
      setFeedbackMsg('Muito cedo!');
      setState('feedback');
      setTimeout(startTrial, 1500);
      return;
    }

    if (state === 'stimulus') {
      const endTime = performance.now();
      const rt = endTime - startTimeRef.current;
      setReactionTime(rt);
      
      if (rt > 500) lapsesRef.current += 1;
      
      resultsRef.current.push(rt);
      setTrialCount(prev => prev + 1);
      
      setFeedbackMsg(`${Math.round(rt)} ms`);
      setState('feedback');

      if (resultsRef.current.length >= TOTAL_TRIALS) {
        setTimeout(finishTest, 1500);
      } else {
        setTimeout(startTrial, 1500);
      }
    }
  };

  const finishTest = () => {
    const validResults = resultsRef.current;
    if (validResults.length === 0) {
      onCancel();
      return;
    }

    const avg = validResults.reduce((a, b) => a + b, 0) / validResults.length;
    const min = Math.min(...validResults);
    const max = Math.max(...validResults);

    const result: PVTResult = {
      testType: TestType.PVT,
      averageReactionTime: Math.round(avg),
      lapses: lapsesRef.current,
      falseStarts: falseStartsRef.current,
      fastestReaction: Math.round(min),
      slowestReaction: Math.round(max),
      timestamp: new Date().toISOString()
    };

    setState('finished');
    onComplete(result);
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  // Intro Screen
  if (state === 'intro') {
    return (
      <div className="flex flex-col h-full p-6 bg-slate-900 text-white">
        <div className="flex-1 flex flex-col justify-center items-center text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mb-4 animate-pulse">
            <i className="lni lni-timer text-4xl text-white"></i>
          </div>
          <h2 className="text-2xl font-bold">Teste de Prontidão</h2>
          <p className="text-slate-300">
            Toque na tela assim que o cronômetro aparecer. Seja o mais rápido possível.
          </p>
          <div className="bg-slate-800 p-4 rounded-lg text-sm text-left w-full border border-slate-700">
            <p className="mb-2"><span className="text-emerald-400">✓</span> Mantenha o foco</p>
            <p className="mb-2"><span className="text-emerald-400">✓</span> Evite distrações</p>
            <p><span className="text-emerald-400">✓</span> Segure o dispositivo com firmeza</p>
          </div>
        </div>
        <div className="space-y-4">
          <Button onClick={startTrial} variant="primary" className="bg-emerald-600 hover:bg-emerald-700">
            INICIAR TESTE
          </Button>
          <Button onClick={onCancel} variant="ghost" className="text-slate-400">
            Cancelar
          </Button>
        </div>
      </div>
    );
  }

  // Active Game State
  return (
    <div 
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center cursor-pointer select-none touch-manipulation transition-colors duration-200
        ${state === 'waiting' ? 'bg-slate-900' : ''}
        ${state === 'stimulus' ? 'bg-emerald-500' : ''}
        ${state === 'feedback' ? 'bg-slate-800' : ''}
      `}
      onPointerDown={handleTouch}
    >
      {state === 'waiting' && (
        <div className="text-slate-500 text-xl font-medium animate-pulse">Aguarde...</div>
      )}

      {state === 'stimulus' && (
        <div className="text-white text-4xl font-black scale-110 transition-transform">TOQUE!</div>
      )}

      {state === 'feedback' && (
        <div className="text-center">
           <div className="text-6xl font-black text-white mb-2">{feedbackMsg}</div>
           <div className="text-slate-400 text-sm">{TOTAL_TRIALS - trialCount} tentativas restantes</div>
        </div>
      )}
      
      {/* Safe exit area */}
      <button 
        onClick={(e) => { e.stopPropagation(); onCancel(); }}
        className="absolute top-8 right-8 text-white/50 hover:text-white p-2"
      >
        <i className="lni lni-close text-2xl"></i>
      </button>
    </div>
  );
};