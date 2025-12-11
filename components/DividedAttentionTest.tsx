import React, { useState, useRef, useEffect } from 'react';
import { DividedResult, TestType } from '../types';
import { Button } from './Button';

interface Props { onComplete: (res: DividedResult) => void; onCancel: () => void; }

export const DividedAttentionTest: React.FC<Props> = ({ onComplete, onCancel }) => {
    const [state, setState] = useState<'intro' | 'test' | 'ask' | 'end'>('intro');
    const [stimulus, setStimulus] = useState<'none' | 'target' | 'distractor'>('none');
    const [symbol, setSymbol] = useState(''); // Number to count
    const [userCount, setUserCount] = useState(0);

    const targetCountRef = useRef(0); // How many times '7' appeared
    const reactionTimesRef = useRef<number[]>([]);
    const startTimeRef = useRef(0);

    const TOTAL_DURATION = 15000; // 15 seconds for demo

    const startTest = () => {
        setState('test');
        targetCountRef.current = 0;

        // Main loop
        const end = Date.now() + TOTAL_DURATION;

        const cycle = () => {
            if (Date.now() > end) {
                setState('ask');
                return;
            }

            const isTarget = Math.random() > 0.6;
            const num = Math.floor(Math.random() * 9) + 1; // 1-9

            // Task: Tap circle (reaction). Count number '7'.
            if (num === 7) targetCountRef.current++;

            setSymbol(num.toString());
            setStimulus('target'); // Using target as "Show" state
            startTimeRef.current = performance.now();

            setTimeout(() => {
                setStimulus('none');
                setTimeout(cycle, 1000 + Math.random() * 1000);
            }, 1500); // Show for 1.5s (easier)
        };

        cycle();
    };

    const handleTap = () => {
        if (stimulus !== 'none') {
            const rt = performance.now() - startTimeRef.current;
            reactionTimesRef.current.push(rt);
        }
    };

    const submitCount = () => {
        const avgRT = reactionTimesRef.current.length ? reactionTimesRef.current.reduce((a, b) => a + b, 0) / reactionTimesRef.current.length : 0;
        // Accuracy logic: 100% - distance from real count
        const diff = Math.abs(userCount - targetCountRef.current);
        const acc = Math.max(0, 100 - (diff * 20));

        onComplete({
            testType: TestType.DIVIDED,
            timestamp: new Date().toISOString(),
            reactionTime: Math.round(avgRT),
            mathAccuracy: acc
        });
    };

    if (state === 'intro') {
        return (
            <div className="flex flex-col h-full p-6 bg-slate-900 text-white justify-center text-center">
                <h2 className="text-2xl font-bold mb-4">Atenção Dividida</h2>
                <div className="bg-slate-800 p-4 rounded-lg text-left mb-6 space-y-2">
                    <p>1. Toque no <strong>botão verde</strong> sempre que um número aparecer.</p>
                    <p>2. <strong>Conte mentalmente</strong> quantas vezes o número <span className="text-yellow-400 font-bold text-xl">7</span> aparece.</p>
                </div>
                <Button onClick={startTest}>INICIAR</Button>
                <Button variant="ghost" onClick={onCancel} className="mt-4">Sair</Button>
            </div>
        );
    }

    if (state === 'ask') {
        return (
            <div className="flex flex-col h-full p-6 bg-slate-900 text-white justify-center items-center">
                <h2 className="text-2xl font-bold mb-8">Quantos '7' apareceram?</h2>
                <div className="flex items-center gap-6 mb-8">
                    <button onClick={() => setUserCount(c => Math.max(0, c - 1))} className="w-16 h-16 bg-slate-700 rounded-full text-2xl">-</button>
                    <span className="text-6xl font-black">{userCount}</span>
                    <button onClick={() => setUserCount(c => c + 1)} className="w-16 h-16 bg-slate-700 rounded-full text-2xl">+</button>
                </div>
                <Button onClick={submitCount}>CONFIRMAR</Button>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-slate-900">
            {/* Visual Task Area */}
            <div className="flex-1 flex items-center justify-center">
                {stimulus !== 'none' && (
                    <div className="text-9xl font-black text-white">{symbol}</div>
                )}
            </div>

            {/* Reaction Button Area */}
            <div className="p-6">
                <button
                    className="w-full h-32 bg-emerald-600 rounded-2xl shadow-lg active:scale-95 transition-transform flex items-center justify-center text-white font-bold text-xl"
                    onPointerDown={handleTap}
                >
                    TOQUE AO VER NÚMERO
                </button>
            </div>
        </div>
    );
};