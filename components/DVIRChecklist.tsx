import React, { useState } from 'react';
import { Button } from './Button';
import { DVIRResult, DVIRItem, TestType } from '../types';
import { useUI } from '../contexts/UIContext';

interface DVIRChecklistProps {
  onComplete: (result: DVIRResult) => void;
  onCancel: () => void;
}

const INITIAL_ITEMS: DVIRItem[] = [
  { id: '1', label: 'Freios (Serviço/Mão)', status: 'ok' },
  { id: '2', label: 'Pneus (Pressão/Estado)', status: 'ok' },
  { id: '3', label: 'Luzes e Sinalização', status: 'ok' },
  { id: '4', label: 'Fluidos (Óleo/Água)', status: 'ok' },
  { id: '5', label: 'Limpadores/Para-brisa', status: 'ok' },
  { id: '6', label: 'Espelhos e Vidros', status: 'ok' },
  { id: '7', label: 'Painel e Instrumentos', status: 'ok' },
  { id: '8', label: 'Kit de Emergência', status: 'ok' },
];

export const DVIRChecklist: React.FC<DVIRChecklistProps> = ({ onComplete, onCancel }) => {
  const { addToast } = useUI();
  const [items, setItems] = useState<DVIRItem[]>(INITIAL_ITEMS);
  const [odometer, setOdometer] = useState('');
  const [vehicleId, setVehicleId] = useState('');

  const toggleStatus = (id: string) => {
    setItems(prev => prev.map(item => 
      item.id === id ? { ...item, status: item.status === 'ok' ? 'fail' : 'ok' } : item
    ));
  };

  const handleSubmit = () => {
    if (!vehicleId || !odometer) {
        addToast("Preencha a placa e o hodômetro.", 'warning'); 
        return;
    }

    const failedItems = items.filter(i => i.status === 'fail');
    const result: DVIRResult = {
        testType: TestType.DVIR,
        timestamp: new Date().toISOString(),
        vehicleId,
        odometer: parseInt(odometer),
        items,
        passed: failedItems.length === 0
    };

    onComplete(result);
  };

  const progress = Math.round((items.filter(i => i.status === 'ok').length / items.length) * 100);

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="bg-slate-900 px-6 pt-8 pb-12 text-white shadow-xl z-10">
         <div className="flex justify-between items-start mb-4">
             <div>
                <h2 className="text-2xl font-black flex items-center gap-2">
                    <i className="lni lni-bus text-indigo-400"></i> Inspeção Diária
                </h2>
                <p className="text-slate-400 text-sm mt-1">Verificação obrigatória de segurança.</p>
             </div>
             <div className="bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                 <span className="text-xs font-mono font-bold text-emerald-400">{new Date().toLocaleDateString()}</span>
             </div>
         </div>
      </div>

      <div className="flex-1 px-4 -mt-8 pb-32 overflow-y-auto no-scrollbar">
         {/* Vehicle Data Card */}
         <div className="bg-white p-5 rounded-2xl shadow-lg border border-slate-100 mb-6 space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                <i className="lni lni-car"></i> Dados do Veículo
            </h3>
            <div className="grid grid-cols-2 gap-4">
                <div className="relative group">
                    <i className="lni lni-tag absolute top-3.5 left-3 text-slate-400 group-focus-within:text-indigo-600 transition-colors"></i>
                    <input 
                        type="text" 
                        className="w-full pl-9 p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono font-bold text-slate-800 uppercase focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        placeholder="PLACA"
                        value={vehicleId}
                        onChange={e => setVehicleId(e.target.value)}
                    />
                </div>
                <div className="relative group">
                    <i className="lni lni-dashboard absolute top-3.5 left-3 text-slate-400 group-focus-within:text-indigo-600 transition-colors"></i>
                    <input 
                        type="number" 
                        className="w-full pl-9 p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                        placeholder="KM ATUAL"
                        value={odometer}
                        onChange={e => setOdometer(e.target.value)}
                    />
                </div>
            </div>
         </div>

         {/* Checklist Items */}
         <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">Itens de Verificação ({items.length})</h3>
         <div className="space-y-3">
            {items.map(item => (
                <button 
                    key={item.id} 
                    onClick={() => toggleStatus(item.id)}
                    className={`w-full p-4 rounded-xl shadow-sm border flex items-center justify-between transition-all duration-200 group active:scale-[0.98] ${
                        item.status === 'ok' 
                        ? 'bg-white border-slate-100 hover:border-emerald-200' 
                        : 'bg-rose-50 border-rose-200 shadow-rose-100'
                    }`}
                >
                    <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                            item.status === 'ok' ? 'bg-slate-100 text-slate-400 group-hover:text-emerald-500 group-hover:bg-emerald-50' : 'bg-rose-100 text-rose-500'
                        }`}>
                            <i className={`lni ${item.status === 'ok' ? 'lni-checkmark' : 'lni-warning'} text-lg`}></i>
                        </div>
                        <span className={`font-bold text-sm text-left ${item.status === 'ok' ? 'text-slate-700' : 'text-rose-700'}`}>
                            {item.label}
                        </span>
                    </div>
                    
                    {/* Toggle Switch Visual */}
                    <div className={`w-12 h-7 rounded-full p-1 transition-colors duration-300 ${item.status === 'ok' ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                        <div className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-300 ${item.status === 'ok' ? 'translate-x-5' : 'translate-x-0'}`}></div>
                    </div>
                </button>
            ))}
         </div>
      </div>

      {/* Footer Action */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur border-t border-slate-200 z-20 shadow-[0_-5px_20px_rgba(0,0,0,0.05)]">
         <div className="flex gap-3 max-w-md mx-auto">
            <Button variant="ghost" onClick={onCancel} className="!w-auto text-slate-500">Voltar</Button>
            <Button 
                onClick={handleSubmit} 
                className={`flex-1 shadow-xl ${items.some(i => i.status === 'fail') ? '!bg-amber-500 hover:!bg-amber-600' : '!bg-indigo-600'}`}
            >
                {items.some(i => i.status === 'fail') ? (
                    <><i className="lni lni-warning mr-2"></i> REPORTAR FALHAS ({items.filter(i => i.status === 'fail').length})</>
                ) : (
                    <><i className="lni lni-checkmark-circle mr-2"></i> CONFIRMAR TUDO OK</>
                )}
            </Button>
         </div>
      </div>
    </div>
  );
};