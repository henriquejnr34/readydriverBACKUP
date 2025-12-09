import React, { useState, useEffect } from 'react';
import { CorsiResult, TestType } from '../types';
import { Button } from './Button';

interface Props { onComplete: (res: CorsiResult) => void; onCancel: () => void; }

export const CorsiTest: React.FC<Props> = ({ onComplete, onCancel }) => {
  const [level, setLevel] = useState(2); // Start with 2 blocks
  const [sequence, setSequence] = useState<number[]>([]);
  const [userSequence, setUserSequence] = useState<number[]>([]);
  const [state, setState] = useState<'intro' | 'show' | 'input' | 'fail'>('intro');
  const [activeBlock, setActiveBlock] = useState<number | null>(null);

  const blocks = [0, 1, 2, 3, 4, 5, 6, 7, 8]; // 3x3 grid

  const startLevel = () => {
    const newSeq = [];
    for(let i=0; i<level; i++) {
        newSeq.push(Math.floor(Math.random() * 9));
    }
    setSequence(newSeq);
    setUserSequence([]);
    setState('show');
    playSequence(newSeq);
  };

  const playSequence = (seq: number[]) => {
    let i = 0;
    const interval = setInterval(() => {
        if (i >= seq.length) {
            clearInterval(interval);
            setActiveBlock(null);
            setState('input');
            return;
        }
        setActiveBlock(seq[i]);
        setTimeout(() => setActiveBlock(null), 600); // Light up time
        i++;
    }, 1000); // Gap between blocks
  };

  const handleTap = (index: number) => {
    if (state !== 'input') return;
    
    // Visual feedback
    setActiveBlock(index);
    setTimeout(() => setActiveBlock(null), 200);

    const nextExpected = sequence[userSequence.length];
    if (index !== nextExpected) {
        setState('fail');
        setTimeout(() => {
             onComplete({
                testType: TestType.CORSI,
                timestamp: new Date().toISOString(),
                maxLevel: level - 1
             });
        }, 1500);
        return;
    }

    const newUserSeq = [...userSequence, index];
    setUserSequence(newUserSeq);

    if (newUserSeq.length === sequence.length) {
        // Level complete
        setTimeout(() => {
            setLevel(l => l + 1);
            startLevel();
        }, 1000);
    }
  };

  useEffect(() => {
      if (state === 'intro') {
          // Do nothing
      } else if (state === 'show' && sequence.length === 0) {
          startLevel();
      }
  }, [state]);

  if (state === 'intro') {
      return (
          <div className="flex flex-col h-full p-6 bg-slate-900 text-white justify-center text-center">
              <h2 className="text-2xl font-bold mb-4">Memória (Corsi)</h2>
              <p className="mb-8 text-slate-300">Repita a sequência de luzes na mesma ordem.</p>
              <Button onClick={startLevel}>INICIAR</Button>
              <Button variant="ghost" onClick={onCancel} className="mt-4">Sair</Button>
          </div>
      );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full bg-slate-900 p-4">
        {state === 'show' && <div className="text-yellow-400 font-bold mb-4">MEMORIZE...</div>}
        {state === 'input' && <div className="text-emerald-400 font-bold mb-4">REPITA</div>}
        {state === 'fail' && <div className="text-rose-500 font-bold mb-4">ERROU</div>}

        <div className="grid grid-cols-3 gap-4 w-full max-w-sm aspect-square">
            {blocks.map(i => (
                <div 
                    key={i}
                    onPointerDown={() => handleTap(i)}
                    className={`rounded-xl transition-colors duration-200 
                        ${activeBlock === i ? 'bg-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.6)] scale-95' : 'bg-slate-700'}
                    `}
                ></div>
            ))}
        </div>
        <div className="mt-8 text-slate-500">Nível {level}</div>
    </div>
  );
};