import React, { useState, useEffect, useRef } from 'react';
import { CTTResult, TestType } from '../types';
import { Button } from './Button';

interface Props { onComplete: (res: CTTResult) => void; onCancel: () => void; }

export const CTTTest: React.FC<Props> = ({ onComplete, onCancel }) => {
  const [playing, setPlaying] = useState(false);
  const [ballPos, setBallPos] = useState(0); // -100 to 100
  const [gameOver, setGameOver] = useState(false);

  const velocityRef = useRef(0);
  const positionRef = useRef(0);
  const difficultyRef = useRef(1.0); // Increases over time
  const startTimeRef = useRef(0);
  const frameRef = useRef(0);

  const startGame = () => {
    setPlaying(true);
    setGameOver(false);
    positionRef.current = 0;
    velocityRef.current = 0;
    difficultyRef.current = 1.0;
    startTimeRef.current = performance.now();

    // Initial gentle push or center start
    velocityRef.current = 0;
    setBallPos(0);
    loop();
  };

  const loop = () => {
    const now = performance.now();
    const elapsed = (now - startTimeRef.current) / 1000;

    // Instability factor increases slower
    const lambda = 1.2 + (elapsed * 0.05);

    // Physics: Unstable system dx/dt = lambda * x + control
    // Added damping (0.95) to make it less slippery
    velocityRef.current += (positionRef.current * lambda * 0.012);
    velocityRef.current *= 0.98; // Friction
    positionRef.current += velocityRef.current;

    setBallPos(positionRef.current);
    difficultyRef.current = elapsed;

    if (Math.abs(positionRef.current) > 100) {
      endGame(elapsed);
    } else {
      frameRef.current = requestAnimationFrame(loop);
    }
  };

  const control = (direction: number) => {
    // Apply counter-force (increased for better control)
    velocityRef.current += (direction * 6);
  };

  const endGame = (duration: number) => {
    cancelAnimationFrame(frameRef.current);
    setPlaying(false);
    setGameOver(true);

    setTimeout(() => {
      onComplete({
        testType: TestType.CTT,
        timestamp: new Date().toISOString(),
        duration: parseFloat(duration.toFixed(2)),
        deviations: 0 // Simplified
      });
    }, 1500);
  };

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  if (!playing && !gameOver) {
    return (
      <div className="flex flex-col h-full p-6 bg-slate-900 text-white justify-center items-center text-center">
        <h2 className="text-2xl font-bold mb-4">Rastreamento Crítico</h2>
        <p className="mb-8 text-slate-300">Mantenha a barra azul dentro da área central tocando na Esquerda ou Direita.</p>
        <Button onClick={startGame}>INICIAR</Button>
        <Button variant="ghost" onClick={onCancel} className="mt-4">Cancelar</Button>
      </div>
    );
  }

  if (gameOver) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-900 text-white">
        <h1 className="text-4xl font-bold text-rose-500">Falhou!</h1>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col">
      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
        {/* Safe Zone */}
        <div className="absolute w-1/2 h-full bg-slate-800 border-l-2 border-r-2 border-slate-600"></div>
        {/* Ball/Bar */}
        <div
          className="absolute w-12 h-32 bg-blue-500 rounded-full shadow-[0_0_20px_rgba(59,130,246,0.8)] transition-transform duration-75 will-change-transform"
          style={{ transform: `translateX(${ballPos * 3}px)` }}
        ></div>
        <div className="absolute top-4 text-white font-mono text-xl">{difficultyRef.current.toFixed(1)}s</div>
      </div>

      {/* Controls */}
      <div className="h-1/3 flex">
        <button
          className="flex-1 bg-slate-800 border-r border-slate-700 active:bg-slate-700 text-white text-4xl"
          onPointerDown={() => control(-1)}
        >
          <i className="lni lni-arrow-left"></i>
        </button>
        <button
          className="flex-1 bg-slate-800 active:bg-slate-700 text-white text-4xl"
          onPointerDown={() => control(1)}
        >
          <i className="lni lni-arrow-right"></i>
        </button>
      </div>
    </div>
  );
};