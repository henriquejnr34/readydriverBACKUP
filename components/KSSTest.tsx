import React, { useState } from 'react';
import { KSSResult, TestType } from '../types';
import { Button } from './Button';

interface Props {
  onComplete: (res: KSSResult) => void;
  onCancel: () => void;
}

const descriptions = [
  "Extremamente alerta",
  "Muito alerta",
  "Alerta",
  "Bastante alerta",
  "Nem alerta nem sonolento",
  "Alguns sinais de sonolência",
  "Sonolento, mas sem esforço para ficar acordado",
  "Sonolento, com algum esforço para ficar acordado",
  "Muito sonolento, grande esforço, lutando contra o sono"
];

export const KSSTest: React.FC<Props> = ({ onComplete, onCancel }) => {
  const [value, setValue] = useState(5);

  const handleSubmit = () => {
    onComplete({
      testType: TestType.KSS,
      timestamp: new Date().toISOString(),
      score: value
    });
  };

  return (
    <div className="flex flex-col h-full p-6 bg-slate-50">
      <h2 className="text-2xl font-bold text-slate-800 mb-2">Escala KSS</h2>
      <p className="text-slate-500 mb-8">Como você se sente agora?</p>

      <div className="flex-1 flex flex-col justify-center space-y-8">
        <div className="text-center p-6 bg-white rounded-2xl shadow-sm border border-slate-200">
          <div className="text-6xl font-black text-indigo-600 mb-4">{value}</div>
          <div className="text-xl font-medium text-slate-700 h-16">{descriptions[value - 1]}</div>
        </div>

        <input 
          type="range" 
          min="1" 
          max="9" 
          step="1" 
          value={value} 
          onChange={(e) => setValue(parseInt(e.target.value))}
          className="w-full h-4 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
        />
        
        <div className="flex justify-between text-xs text-slate-400 font-bold uppercase">
          <span>Alerta</span>
          <span>Sonolento</span>
        </div>
      </div>

      <div className="space-y-3 mt-auto">
        <Button onClick={handleSubmit}>CONFIRMAR</Button>
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
      </div>
    </div>
  );
};