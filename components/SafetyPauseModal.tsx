import React, { useState } from 'react';
import { Button } from './Button';
import { SafetyReport } from '../types';

interface Props {
  onConfirm: (report: SafetyReport) => void;
  onCancel: () => void;
}

const REASONS = [
  "Cansaço excessivo repentino",
  "Problema familiar/pessoal",
  "Mal-estar físico / Saúde",
  "Condições da via inseguras",
  "Veículo com comportamento estranho",
  "Medicamento com efeito colateral"
];

export const SafetyPauseModal: React.FC<Props> = ({ onConfirm, onCancel }) => {
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [description, setDescription] = useState('');

  const handleSubmit = () => {
    if (!selectedReason) return;
    onConfirm({
      timestamp: new Date().toISOString(),
      reason: selectedReason,
      description: description
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/95 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="bg-amber-400 p-6">
           <h2 className="text-xl font-bold text-amber-950 flex items-center gap-2">
             <i className="lni lni-hand text-2xl"></i>
             Pausa Autônoma de Segurança
           </h2>
           <p className="text-amber-900/80 text-sm mt-1 leading-snug">
             Sua segurança é prioridade. Utilize este recurso para suspender a atividade sem penalidade automática caso não se sinta apto.
           </p>
        </div>
        
        <div className="p-6 overflow-y-auto">
           <label className="block text-sm font-bold text-slate-700 mb-3">Qual o motivo principal?</label>
           <div className="space-y-2 mb-6">
              {REASONS.map(reason => (
                <button
                  key={reason}
                  onClick={() => setSelectedReason(reason)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    selectedReason === reason 
                    ? 'bg-amber-50 border-amber-400 text-amber-900 font-bold shadow-sm' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {reason}
                </button>
              ))}
           </div>

           <label className="block text-sm font-bold text-slate-700 mb-2">Observações (Opcional)</label>
           <textarea
             className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
             rows={3}
             placeholder="Detalhe a situação se necessário..."
             value={description}
             onChange={(e) => setDescription(e.target.value)}
           ></textarea>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
           <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
           <Button 
             className="bg-amber-500 hover:bg-amber-600 text-white" 
             onClick={handleSubmit}
             disabled={!selectedReason}
           >
             CONFIRMAR PAUSA
           </Button>
        </div>
      </div>
    </div>
  );
};