import React, { useState } from 'react';
import { DriverProfile, ReadinessStatus } from '../types';
import { Button } from './Button';
import { HistoryChart } from './HistoryChart';
import { useUI } from '../contexts/UIContext';

interface DriverDetailsModalProps {
  driver: DriverProfile;
  onClose: () => void;
  onCall: () => void;
  onAssignTraining: () => void;
}

export const DriverDetailsModal: React.FC<DriverDetailsModalProps> = ({ driver: initialDriver, onClose, onCall, onAssignTraining }) => {
  const { addToast } = useUI();
  const [driver, setDriver] = useState(initialDriver);
  const [isLoadingBlock, setIsLoadingBlock] = useState(false);

  // Mock Data for specific driver history
  const mockHistory = Array.from({ length: 10 }).map((_, i) => ({
    timestamp: new Date(Date.now() - i * 86400000).toISOString(),
    averageReactionTime: 250 + Math.random() * 100,
    lapses: Math.floor(Math.random() * 2),
    testType: 'PVT' as any
  })).reverse();

  const toggleVehicleBlock = () => {
    setIsLoadingBlock(true);
    // Simulate API Call to TMS
    setTimeout(() => {
        setDriver(prev => ({
            ...prev,
            isVehicleBlocked: !prev.isVehicleBlocked
        }));
        setIsLoadingBlock(false);
        addToast(driver.isVehicleBlocked ? 'Veículo liberado.' : 'Veículo bloqueado com sucesso.', 'success');
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        
        <div className="bg-slate-50 p-6 border-b border-slate-100 flex justify-between items-start sticky top-0 z-10">
           <div className="flex gap-4">
              <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center text-2xl font-bold text-slate-500">
                 {driver.name.charAt(0)}
              </div>
              <div>
                 <h2 className="text-xl font-bold text-slate-800">{driver.name}</h2>
                 <p className="text-sm text-slate-500">CNH: {driver.license} • {driver.phone}</p>
                 <div className="mt-2 flex gap-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${driver.status === ReadinessStatus.FIT ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {driver.status}
                    </span>
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-600">
                        Score: {driver.riskScore}
                    </span>
                 </div>
              </div>
           </div>
           <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              <i className="lni lni-close text-xl"></i>
           </button>
        </div>

        <div className="p-6 space-y-6">
           
           {/* Actions / TMS Integration */}
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {driver.status === ReadinessStatus.UNFIT && (
                   <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl flex items-center justify-between col-span-1 md:col-span-2">
                      <div className="flex gap-3 items-center">
                         <i className="lni lni-warning text-rose-600 text-2xl"></i>
                         <div>
                            <h4 className="font-bold text-rose-700">Ação Necessária</h4>
                            <p className="text-xs text-rose-600">Motorista inapto. Telemedicina recomendada.</p>
                         </div>
                      </div>
                      <Button variant="danger" className="!w-auto !py-2 !text-sm" onClick={onCall}>
                         <i className="lni lni-video"></i> Chamar
                      </Button>
                   </div>
               )}

               {/* TMS Integration Panel */}
               <div className="col-span-1 md:col-span-2 bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
                    <div>
                        <p className="text-xs text-slate-400 font-bold uppercase">Integração TMS/Frota</p>
                        <p className="font-mono text-lg">{driver.vehiclePlate || 'ABC-1234'}</p>
                        <p className={`text-xs font-bold ${driver.isVehicleBlocked ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {driver.isVehicleBlocked ? 'VEÍCULO BLOQUEADO' : 'VEÍCULO LIBERADO'}
                        </p>
                    </div>
                    <Button 
                        variant={driver.isVehicleBlocked ? 'secondary' : 'danger'} 
                        className="!w-auto !py-2 !text-sm"
                        onClick={toggleVehicleBlock}
                        isLoading={isLoadingBlock}
                    >
                        {driver.isVehicleBlocked ? 'LIBERAR VEÍCULO' : 'BLOQUEAR VEÍCULO'}
                    </Button>
               </div>
           </div>
           
           {/* Training Section */}
           <div>
             <div className="flex justify-between items-center mb-2">
               <h3 className="font-bold text-slate-800">Treinamentos</h3>
               <button onClick={onAssignTraining} className="text-xs font-bold text-indigo-600 hover:underline">
                 + Atribuir Curso
               </button>
             </div>
             {driver.trainings && driver.trainings.length > 0 ? (
               <div className="space-y-2">
                 {driver.trainings.map(t => (
                   <div key={t.id} className="bg-slate-50 p-3 rounded-lg border border-slate-100 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-sm text-slate-700">{t.title}</p>
                        <p className="text-xs text-slate-500">{t.description}</p>
                      </div>
                      <span className={`text-[10px] px-2 py-1 rounded font-bold ${t.completed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {t.completed ? 'CONCLUÍDO' : 'PENDENTE'}
                      </span>
                   </div>
                 ))}
               </div>
             ) : (
               <div className="text-center py-4 bg-slate-50 rounded-lg text-slate-400 text-sm">
                 Nenhum treinamento atribuído.
               </div>
             )}
           </div>

           <div>
              <h3 className="font-bold text-slate-800 mb-4">Evolução de Prontidão (10 dias)</h3>
              <div className="bg-white border border-slate-100 rounded-xl p-4 h-64">
                 <HistoryChart history={mockHistory as any} />
              </div>
           </div>

           <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl">
                 <p className="text-xs font-bold text-slate-400 uppercase">Sequência (Streak)</p>
                 <p className="text-2xl font-bold text-slate-800">{driver.streakDays} Dias</p>
                 <p className="text-xs text-slate-500">Sem incidentes de fadiga</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl">
                 <p className="text-xs font-bold text-slate-400 uppercase">Média RT</p>
                 <p className="text-2xl font-bold text-slate-800">284 ms</p>
                 <p className="text-xs text-slate-500">Últimos 30 dias</p>
              </div>
           </div>

        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 sticky bottom-0 z-10">
           <Button variant="ghost" onClick={onClose} className="!w-auto">Fechar</Button>
           <Button variant="secondary" className="!w-auto">Relatório PDF</Button>
        </div>

      </div>
    </div>
  );
};