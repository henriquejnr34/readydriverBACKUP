import React, { useState, useRef, useEffect } from 'react';
import { GoNoGoResult, TestType } from '../types';
import { Button } from './Button';

interface Props { onComplete: (res: GoNoGoResult) => void; onCancel: () => void; }

export const GoNoGoTest: React.FC<Props> = ({ onComplete, onCancel }) => {
  const [state, setState] = useState<'intro' | 'wait' | 'go' | 'nogo' | 'end'>('intro');
  const [score, setScore] = useState({ correct: 0, commission: 0, omission: 0, total: 0 });
  const resultsRef = useRef<number[]>([]);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startTimeRef = useRef(0);

  const TOTAL_TRIALS = 10;

  const nextTrial = () => {
    if (score.total >= TOTAL_TRIALS) {
      finish();
      return;
    }
    setState('wait');
    const delay = 1000 + Math.random() * 1500;
    timeoutRef.current = setTimeout(() => {
      const isGo = Math.random() > 0.3; // 70% Go, 30% No-Go
      startTimeRef.current = performance.now();
      setState(isGo ? 'go' : 'nogo');
      
      // Auto-fail omission if too slow (1.5s)
      timeoutRef.current = setTimeout(() => {
        handleInput(false); // Time out
      }, 1500);
    }, delay);
  };

  const handleInput = (clicked: boolean) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    const rt = performance.now() - startTimeRef.current;

    let newScore = { ...score, total: score.total + 1 };

    if (state === 'go') {
      if (clicked) {
        resultsRef.current.push(rt);
        newScore.correct++;
      } else {
        newScore.omission++; // Missed a Go
      }
    } else if (state === 'nogo') {
      if (clicked) {
        newScore.commission++; // Tapped on Red
      } else {
        newScore.correct++; // Correctly ignored Red
      }
    }

    setScore(newScore);
    if (newScore.total >= TOTAL_TRIALS) finish(newScore);
    else nextTrial();
  };

  const finish = (finalScore = score) => {
    setState('end');
    const avgRT = resultsRef.current.length ? resultsRef.current.reduce((a,b)=>a+b,0)/resultsRef.current.length : 0;
    const acc = (finalScore.correct / TOTAL_TRIALS) * 100;
    
    setTimeout(() => {
        onComplete({
            testType: TestType.GONOGO,
            timestamp: new Date().toISOString(),
            accuracy: Math.round(acc),
            avgReactionTime: Math.round(avgRT),
            commissionErrors: finalScore.commission,
            omissionErrors: finalScore.omission
        });
    }, 1000);
  };

  if (state === 'intro') {
    return (
      <div className="p-6 h-full flex flex-col bg-slate-900 text-white justify-center text-center">
        <h2 className="text-3xl font-bold mb-4">Go / No-Go</h2>
        <p className="mb-8 text-slate-300">Toque rápido no <span className="text-emerald-400 font-bold">VERDE</span>.<br/>Não toque no <span className="text-rose-400 font-bold">VERMELHO</span>.</p>
        <Button onClick={() => { setScore({ correct:0, commission:0, omission:0, total:0 }); nextTrial(); }}>INICIAR</Button>
        <Button variant="ghost" onClick={onCancel} className="mt-4">Sair</Button>
      </div>
    );
  }

  return (
    <div 
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center touch-manipulation cursor-pointer
        ${state === 'wait' ? 'bg-slate-800' : ''}
        ${state === 'go' ? 'bg-emerald-500' : ''}
        ${state === 'nogo' ? 'bg-rose-500' : ''}
      `}
      onPointerDown={() => { if (state !== 'wait') handleInput(true); }}
    >
        {state === 'wait' && <div className="text-4xl text-white opacity-50">+</div>}
        {state === 'go' && <div className="text-6xl font-black text-white">VAI!</div>}
        {state === 'nogo' && <div className="text-6xl font-black text-white">PARE!</div>}
        <div className="absolute top-6 right-6 text-white font-mono">{score.total}/{TOTAL_TRIALS}</div>
    </div>
  );
};