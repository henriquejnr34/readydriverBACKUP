import React, { useState, useEffect } from 'react';
import { Tenant, User, ReadinessStatus, AuditLog, DriverProfile, TestType } from '../types';
import { Button } from './Button';
import { TelemedicineModal } from './TelemedicineModal';
import { DriverDetailsModal } from './DriverDetailsModal';
import { FleetMap } from './FleetMap';
import { AddDriverModal } from './AddDriverModal';
import { useUI } from '../contexts/UIContext';
import { UserService, VehicleService } from '../services/api';
import api from '../services/api';
import { io } from 'socket.io-client';

interface AdminDashboardProps {
   user: User;
   tenant: Tenant;
   onLogout: () => void;
}

// --- MOCK DATA FOR UI ---
// These will be replaced by API calls in Phase 3
// MOCK_PENDING_TESTS removed


const MOCK_AUDIT_LOGS: AuditLog[] = [
   { id: 'a1', timestamp: '2023-10-27 10:30:00', actorName: 'João P. Oliveira', action: 'TEST_FAILED', details: 'Falhou no teste PVT (Lapsos > 5)', severity: 'critical' },
   { id: 'a2', timestamp: '2023-10-27 10:32:15', actorName: 'Sistema', action: 'ALERT_SENT', details: 'Notificação enviada para Gestor (SMS)', severity: 'warning' },
   { id: 'a3', timestamp: '2023-10-27 10:35:00', actorName: 'Gestor Ana', action: 'VIEWED_REPORT', details: 'Acessou detalhes de João P. Oliveira', severity: 'info' },
   { id: 'a4', timestamp: '2023-10-27 10:40:00', actorName: 'Gestor Ana', action: 'TELEMED_START', details: 'Iniciou chamada com João P. Oliveira', severity: 'warning' },
   { id: 'a5', timestamp: '2023-10-27 09:00:00', actorName: 'Carlos Silva', action: 'TEST_PASSED', details: 'Aprovado em PVT e KSS', severity: 'info' },
];

const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:4000');

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ user, tenant: initialTenant, onLogout }) => {
   const { addToast, theme, toggleTheme } = useUI();
   const [tenant, setTenant] = useState(initialTenant);
   const [activeTab, setActiveTab] = useState<'overview' | 'map' | 'drivers' | 'audit' | 'settings'>('overview');
   const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
   const [showAddDriverModal, setShowAddDriverModal] = useState(false);
   const [selectedDriver, setSelectedDriver] = useState<DriverProfile | null>(null);
   const [isTelemedicineActive, setIsTelemedicineActive] = useState(false);
   const [telemedicineTarget, setTelemedicineTarget] = useState<DriverProfile | null>(null);
   const [mapCenter, setMapCenter] = useState<[number, number] | null>(null);

   // Extended State for UI
   const [drivers, setDrivers] = useState<(DriverProfile & { isOnline?: boolean })[]>([]);

   // Filters & Search
   const [searchTerm, setSearchTerm] = useState('');
   const [statusFilter, setStatusFilter] = useState<'ALL' | ReadinessStatus>('ALL');

   // Fetch Data on Mount
   // Fetch Data on Mount
   const loadData = async () => {
      try {
         // 1. Load All Users (filtered by Driver role)
         const allUsers = await UserService.getAll(); // Assumes api.get('/users') returns User[]

         const driverUsers = allUsers
            .filter((u: any) => u.role === 'DRIVER')
            .map((u: any) => ({
               id: u.id,
               name: u.name,
               license: (u as any).license || '---',
               phone: (u as any).phone || '---',
               status: (u as any).status || ReadinessStatus.FIT,
               lastTestTime: (u as any).lastTestTime || '---',
               riskScore: 0,
               streakDays: u.streak || 0,
               vehiclePlate: (u as any).vehiclePlate || (u as any).plate || '---', // Handle both potential field names
               lat: (u as any).lat || 0,
               lng: (u as any).lng || 0,
               trainings: (u as any).trainings || [],
               isOnline: false // Default to offline until socket says otherwise
            }));

         setDrivers(driverUsers);

      } catch (error) {
         console.error("Failed to load data", error);
         addToast("Erro ao carregar lista de motoristas.", "error");
      }
   };

   // Exposed for modal
   const refreshDrivers = () => loadData();

   useEffect(() => {
      loadData();

      // 2. Real-time Listeners
      socket.on('connect', () => {
         console.log('Connected to WebSocket!');
         addToast('Conectado ao servidor em tempo real', 'success');
      });

      socket.on('driverLocationUpdated', (data: any) => {
         if (!data || typeof data.lat !== 'number' || typeof data.lng !== 'number') return;

         setDrivers(prev => {
            const index = prev.findIndex(d => d.id === data.driverId);
            if (index >= 0) {
               // Update existing driver
               return prev.map(d => d.id === data.driverId ? {
                  ...d,
                  lat: data.lat,
                  lng: data.lng,
                  status: data.status as ReadinessStatus,
                  isOnline: true // Mark as Online!
               } : d);
            } else {
               // Unknown driver (maybe new or mismatch), optionally add them? 
               // For now, let's just ignore to keep list consistent with DB, 
               // OR add them as ephemeral only if we really want.
               // Let's NOT add ephemeral to avoid admin/manager showing up if they emit location by mistake.
               return prev;
            }
         });
      });

      socket.on('newCriticalAlert', (data: any) => {
         addToast(`Sinal de Alerta: ${data.message}`, 'error');
      });

      return () => {
         socket.off('driverLocationUpdated');
         socket.off('newCriticalAlert');
         socket.off('connect');
      }
   }, []);

   const [currentCallId, setCurrentCallId] = useState<string | null>(null);

   const startTelemedicine = async (driver: DriverProfile) => {
      setTelemedicineTarget(driver);
      setIsTelemedicineActive(true);
      addToast(`Iniciando chamada com ${driver.name}...`, 'info');

      try {
         const res = await api.post('/call-logs', { driverId: driver.id });
         setCurrentCallId(res.data.id);
      } catch (e) {
         console.error("Failed to log call start", e);
      }
   };

   const endTelemedicine = async () => {
      setIsTelemedicineActive(false);
      if (currentCallId) {
         try {
            await api.patch(`/call-logs/${currentCallId}`, {
               endTime: new Date(),
               notes: "Chamada encerrada pelo gestor."
            });
            setCurrentCallId(null);
            addToast("Chamada registrada no histórico.", 'success');
         } catch (e) {
            console.error("Failed to log call end", e);
         }
      }
   };

   const handleAssignTraining = async (driverId: string) => {
      try {
         await api.post('/users/assign-training', {
            userId: driverId,
            trainingId: 'fatigue-101', // ID or Title handled by backend
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
         });

         setDrivers(prev => prev.map(d => {
            if (d.id === driverId) {
               return {
                  ...d,
                  trainings: [
                     ...d.trainings,
                     {
                        id: `tr-${Date.now()}`,
                        title: "Higiene do Sono & Fadiga",
                        description: "Curso obrigatório (Atribuído pelo Gestor)",
                        assignedDate: new Date().toISOString(),
                        dueDate: new Date(Date.now() + 604800000).toISOString(),
                        completed: false
                     }
                  ]
               };
            }
            return d;
         }));
         addToast("Treinamento atribuído com sucesso!", 'success');
         setSelectedDriver(null);
      } catch (e) {
         console.error(e);
         addToast("Erro ao atribuir treinamento.", 'error');
      }
   };

   const getStatusBadge = (status: ReadinessStatus) => {
      switch (status) {
         case ReadinessStatus.FIT: return <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800">APTO</span>;
         case ReadinessStatus.WARNING: return <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800">ATENÇÃO</span>;
         case ReadinessStatus.UNFIT: return <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800 animate-pulse">INAPTO</span>;
         case ReadinessStatus.PAUSED: return <span className="px-3 py-1 rounded-full text-xs font-black bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800">PAUSA</span>;
      }
   };

   // --- DATA PROCESSING FOR UI ---
   const filteredDrivers = drivers.filter(d => {
      const matchesSearch = d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
         (d.vehiclePlate || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
         (d.license || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesFilter = statusFilter === 'ALL' || d.status === statusFilter;

      return matchesSearch && matchesFilter;
   });

   const handleExport = () => {
      if (drivers.length === 0) {
         addToast("Nenhum dado para exportar.", "error");
         return;
      }

      const csvHeader = "ID,Nome,Placa,Status,Online,Ultimo Teste\n";
      const csvRows = filteredDrivers.map(d =>
         `${d.id},"${d.name}","${d.vehiclePlate}",${d.status},${d.isOnline ? 'SIM' : 'NÃO'},${d.lastTestTime}`
      ).join("\n");

      const blob = new Blob([csvHeader + csvRows], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `drivers_report_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      addToast("Relatório baixado com sucesso!", "success");
   };

   const toggleTestRequirement = (test: TestType) => {
      setTenant(prev => {
         const exists = prev.settings.requiredTests.includes(test);
         const newTests = exists
            ? prev.settings.requiredTests.filter(t => t !== test)
            : [...prev.settings.requiredTests, test];

         return {
            ...prev,
            settings: {
               ...prev.settings,
               requiredTests: newTests
            }
         };
      });
   };

   return (
      <div className="h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col md:flex-row font-sans transition-colors duration-300">

         {/* Mobile Header */}
         <div className="md:hidden bg-slate-900 p-4 flex items-center justify-between shadow-md z-20 shrink-0">
            <div className="flex items-center gap-3">
               <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <i className="lni lni-protection text-white"></i>
               </div>
               <span className="font-bold text-white tracking-tight">ReadyDriver</span>
            </div>
            <button onClick={() => setIsMobileMenuOpen(true)} className="text-white p-2">
               <i className="lni lni-menu text-2xl"></i>
            </button>
         </div>

         {/* Mobile Overlay */}
         {isMobileMenuOpen && (
            <div
               className="fixed inset-0 bg-black/50 z-30 md:hidden backdrop-blur-sm transition-opacity"
               onClick={() => setIsMobileMenuOpen(false)}
            />
         )}

         {/* Modals */}
         {showAddDriverModal && (
            <AddDriverModal
               onClose={() => setShowAddDriverModal(false)}
               onSuccess={() => { refreshDrivers(); addToast('Motorista adicionado!', 'success'); }}
               tenantId={tenant.id}
            />
         )}

         {selectedDriver && (
            <DriverDetailsModal
               driver={drivers.find(d => d.id === selectedDriver.id) || selectedDriver} // Ensure we get latest state
               onClose={() => setSelectedDriver(null)}
               onCall={() => { setSelectedDriver(null); startTelemedicine(selectedDriver); }}
               onAssignTraining={() => handleAssignTraining(selectedDriver.id)}
            />
         )}

         {isTelemedicineActive && telemedicineTarget && (
            <TelemedicineModal
               driver={telemedicineTarget}
               callId={currentCallId}
               onClose={endTelemedicine}
            />
         )}

         {/* Sidebar Navigation */}
         <aside className={`fixed inset-y-0 left-0 z-40 w-72 bg-slate-900 text-white flex flex-col shadow-2xl transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className="p-8 border-b border-slate-800">
               <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                     <i className="lni lni-protection text-xl"></i>
                  </div>
                  <div>
                     <h2 className="font-bold text-lg tracking-tight">ReadyDriver</h2>
                     <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Manager Pro</p>
                  </div>
               </div>
            </div>

            <div className="p-6 bg-slate-800/50 backdrop-blur-sm">
               <p className="text-[10px] text-slate-500 font-bold uppercase mb-2 tracking-wider">Tenant Ativo</p>
               <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                  <h3 className="font-bold text-slate-200 truncate text-sm">{tenant.name}</h3>
               </div>
            </div>

            <nav className="flex-1 p-4 space-y-1">
               {[
                  { id: 'overview', label: 'Visão Geral', icon: 'lni-dashboard' },
                  { id: 'map', label: 'Mapa da Frota', icon: 'lni-map' },
                  { id: 'drivers', label: 'Gestão de Motoristas', icon: 'lni-users' },
                  { id: 'audit', label: 'Auditoria & Logs', icon: 'lni-list' },
                  { id: 'settings', label: 'Configurações', icon: 'lni-cog' },
               ].map(item => (
                  <button
                     key={item.id}
                     onClick={() => {
                        setActiveTab(item.id as any);
                        setIsMobileMenuOpen(false);
                     }}
                     className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group ${activeTab === item.id
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                        }`}
                  >
                     <i className={`lni ${item.icon} text-lg transition-transform group-hover:scale-110`}></i>
                     <span className="font-medium text-sm">{item.label}</span>
                     {activeTab === item.id && <i className="lni lni-chevron-right ml-auto text-xs opacity-50"></i>}
                  </button>
               ))}
            </nav>

            <div className="p-4 border-t border-slate-800">
               <div className="flex items-center gap-3 px-4 py-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
                  <div className="w-9 h-9 bg-slate-700 rounded-full flex items-center justify-center">
                     <span className="font-bold text-xs">{user.name.charAt(0)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                     <p className="text-sm font-bold truncate">{user.name}</p>
                     <p className="text-[10px] text-slate-500 uppercase tracking-wider">Gestor de Frota</p>
                  </div>
                  <button onClick={toggleTheme} className="text-slate-400 hover:text-white transition-colors">
                     <i className={`lni ${theme === 'light' ? 'lni-night' : 'lni-sun'}`}></i>
                  </button>
                  <button onClick={onLogout} className="text-slate-400 hover:text-rose-400 transition-colors">
                     <i className="lni lni-exit"></i>
                  </button>
               </div>
            </div>
         </aside>

         {/* Main Content */}
         <main className="flex-1 overflow-y-auto p-6 md:p-10 bg-slate-50/50 dark:bg-slate-950/50">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-4">
               <div>
                  <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                     {activeTab === 'overview' && 'Torre de Controle'}
                     {activeTab === 'map' && 'Mapa em Tempo Real'}
                     {activeTab === 'drivers' && 'Gestão da Frota'}
                     {activeTab === 'audit' && 'Auditoria do Sistema'}
                     {activeTab === 'settings' && 'Protocolos & Regras'}
                  </h1>
                  <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
                     {activeTab === 'overview' && 'Monitoramento preditivo de fadiga e risco.'}
                     {activeTab === 'map' && 'Geolocalização de alertas e status de operação.'}
                     {activeTab === 'drivers' && 'Administração detalhada dos condutores.'}
                     {activeTab === 'audit' && 'Rastreabilidade completa de eventos de segurança.'}
                     {activeTab === 'settings' && 'Personalize os parâmetros de conformidade.'}
                  </p>
               </div>
               <div className="flex gap-3">
                  <Button variant="secondary" className="!w-auto !py-2.5 !px-5 text-sm !rounded-xl shadow-sm bg-white dark:bg-slate-800 dark:text-white dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700">
                     <i className="lni lni-download mr-2"></i> Exportar Relatório
                  </Button>
               </div>
            </div>

            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
               <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                     <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between relative overflow-hidden group hover:shadow-md transition-all">
                        <div className="absolute right-0 top-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                           <i className="lni lni-delivery text-6xl transform rotate-12 dark:text-white"></i>
                        </div>
                        <div>
                           <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Frota Ativa</p>
                           <h3 className="text-4xl font-black text-slate-800 dark:text-white">124</h3>
                        </div>
                        <div className="w-14 h-14 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-600 dark:text-slate-300 border border-slate-100 dark:border-slate-700">
                           <i className="lni lni-delivery text-2xl"></i>
                        </div>
                     </div>

                     <div className="bg-gradient-to-br from-rose-50 to-white dark:from-rose-900/20 dark:to-slate-900 p-6 rounded-3xl shadow-sm border border-rose-100 dark:border-rose-900/50 flex items-center justify-between relative overflow-hidden group hover:shadow-md transition-all">
                        <div className="absolute right-0 top-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                           <i className="lni lni-warning text-6xl transform rotate-12 text-rose-500"></i>
                        </div>
                        <div>
                           <p className="text-rose-400 text-xs font-bold uppercase tracking-wider mb-1">Risco Crítico</p>
                           <h3 className="text-4xl font-black text-rose-500">3</h3>
                        </div>
                        <div className="w-14 h-14 bg-white/60 dark:bg-rose-900/30 backdrop-blur rounded-2xl flex items-center justify-center text-rose-500 border border-rose-100 dark:border-rose-800 shadow-sm">
                           <i className="lni lni-warning text-2xl"></i>
                        </div>
                     </div>

                     <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between relative overflow-hidden group hover:shadow-md transition-all">
                        <div className="absolute right-0 top-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                           <i className="lni lni-checkmark-circle text-6xl transform rotate-12 text-emerald-500"></i>
                        </div>
                        <div>
                           <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Aderência</p>
                           <h3 className="text-4xl font-black text-emerald-500">98%</h3>
                        </div>
                        <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800">
                           <i className="lni lni-checkmark-circle text-2xl"></i>
                        </div>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                     {/* Mini Map Widget */}
                     <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 p-6 transition-colors">
                        <div className="flex justify-between items-center mb-6">
                           <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
                              <i className="lni lni-map text-indigo-600 dark:text-indigo-400"></i>
                              Mapa de Calor (Live)
                           </h3>
                           <button onClick={() => setActiveTab('map')} className="text-indigo-600 dark:text-indigo-400 text-xs font-bold hover:underline bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-full">Expandir Mapa</button>
                        </div>
                        <div className="h-80 rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-800 relative">
                           <FleetMap drivers={drivers} onSelectDriver={setSelectedDriver} />
                        </div>
                     </div>

                     {/* Compliance Widget */}
                     <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 p-6 flex flex-col transition-colors">
                        <h3 className="font-bold text-lg mb-6 text-slate-800 dark:text-white flex items-center gap-2">
                           <i className="lni lni-timer text-amber-500"></i>
                           Atenção Requerida
                        </h3>
                        {/* Derive Pending/Attention items from Real Drivers */}
                        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                           {drivers
                              .filter(d => d.status === ReadinessStatus.UNFIT || d.status === ReadinessStatus.WARNING)
                              .map(d => (
                                 <div key={d.id} className="p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl flex justify-between items-center group hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-100 dark:hover:border-amber-800 transition-colors">
                                    <div>
                                       <p className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-amber-900 dark:group-hover:text-amber-100">{d.name}</p>
                                       <p className="text-xs text-slate-500 dark:text-slate-400 group-hover:text-amber-700 dark:group-hover:text-amber-300">{d.vehiclePlate || 'Sem Veículo'}</p>
                                    </div>
                                    <div className="text-right">
                                       <span className="text-[10px] font-bold text-slate-400 uppercase group-hover:text-amber-600 dark:group-hover:text-amber-400">Status</span>
                                       <p className={`text-sm font-mono font-bold ${d.status === ReadinessStatus.UNFIT ? 'text-rose-500' : 'text-amber-500'}`}>{d.status === ReadinessStatus.UNFIT ? 'INAPTO' : 'ATENÇÃO'}</p>
                                    </div>
                                 </div>
                              ))}
                           {drivers.filter(d => d.status === ReadinessStatus.UNFIT || d.status === ReadinessStatus.WARNING).length === 0 && (
                              <div className="text-center text-slate-400 py-12 flex flex-col items-center">
                                 <i className="lni lni-checkmark-circle text-4xl mb-2 text-slate-200 dark:text-slate-700"></i>
                                 <p>Tudo certo na frota!</p>
                              </div>
                           )}
                        </div>
                        <Button variant="secondary" className="mt-6 !text-xs !py-3 !rounded-xl dark:bg-slate-800 dark:text-white dark:border-slate-700 dark:hover:bg-slate-700" onClick={() => addToast('Relatório solicitado.', 'info')}>
                           <i className="lni lni-bullhorn mr-2"></i> Solicitar Relatório
                        </Button>
                     </div>
                  </div>
               </div>
            )}

            {/* MAP TAB */}
            {activeTab === 'map' && (
               <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 p-6 h-[700px] flex flex-col animate-in fade-in transition-colors">
                  <h3 className="font-bold text-lg mb-4 text-slate-800 dark:text-white flex items-center gap-2">
                     <div className="w-2 h-2 bg-rose-500 rounded-full animate-pulse"></div>
                     Monitoramento Global
                  </h3>
                  <div className="flex-1 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 relative shadow-inner">
                     <FleetMap
                        drivers={drivers}
                        onSelectDriver={setSelectedDriver}
                        focusedLocation={mapCenter}
                     />
                  </div>
               </div>
            )}

            {/* DRIVERS TAB */}
            {activeTab === 'drivers' && (
               <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden animate-in fade-in transition-colors">
                  <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center bg-slate-50/50 dark:bg-slate-800/50 gap-4">
                     <div className="relative w-full md:w-96">
                        <input
                           type="text"
                           placeholder="Buscar por nome, placa ou CNH..."
                           value={searchTerm}
                           onChange={(e) => setSearchTerm(e.target.value)}
                           className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm text-slate-900 dark:text-white"
                        />
                        <i className="lni lni-search absolute left-3 top-3.5 text-slate-400"></i>
                     </div>
                     <div className="flex gap-2 w-full md:w-auto">
                        <div className="relative">
                           <select
                              value={statusFilter}
                              onChange={(e) => setStatusFilter(e.target.value as any)}
                              className="appearance-none pl-4 pr-10 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 dark:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-sm"
                           >
                              <option value="ALL">Todos os Status</option>
                              <option value={ReadinessStatus.FIT}>Apto</option>
                              <option value={ReadinessStatus.WARNING}>Atenção</option>
                              <option value={ReadinessStatus.UNFIT}>Inapto</option>
                              <option value={ReadinessStatus.PAUSED}>Pausa</option>
                           </select>
                           <i className="lni lni-chevron-down absolute right-3 top-3.5 text-slate-400 pointer-events-none"></i>
                        </div>

                        <Button variant="secondary" onClick={handleExport} className="!w-auto !py-2.5 !px-5 text-sm !rounded-xl bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-sm">
                           <i className='lni lni-download'></i>
                        </Button>
                        <Button variant="primary" onClick={() => setShowAddDriverModal(true)} className="!w-auto !py-2.5 !px-5 text-sm !rounded-xl shadow-indigo-200 dark:shadow-none shadow-lg whitespace-nowrap">
                           <i className="lni lni-plus mr-2"></i> Novo Motorista
                        </Button>
                     </div>
                  </div>
                  <div className="overflow-x-auto">
                     <table className="w-full text-left border-collapse min-w-[800px]">
                        <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                           <tr className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                              <th className="px-6 py-4">Status</th>
                              <th className="px-6 py-4">Motorista</th>
                              <th className="px-6 py-4">Prontidão</th>
                              <th className="px-6 py-4">Último Reporte</th>
                              <th className="px-6 py-4">Streak</th>
                              <th className="px-6 py-4 text-right">Ações</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                           {filteredDrivers.length === 0 ? (
                              <tr>
                                 <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                                    Nenhum motorista encontrado.
                                 </td>
                              </tr>
                           ) : (
                              filteredDrivers.map(driver => (
                                 <tr key={driver.id} className="hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-colors group">
                                    <td className="px-6 py-4">
                                       <div className="flex flex-col items-center justify-center w-fit">
                                          <div className={`w-3 h-3 rounded-full ${driver.isOnline ? 'bg-emerald-500 shadow-emerald-500/50 shadow-lg animate-pulse' : 'bg-slate-300 dark:bg-slate-600'}`}></div>
                                          <span className="text-[10px] font-bold text-slate-400 uppercase mt-1">{driver.isOnline ? 'Online' : 'Offline'}</span>
                                       </div>
                                    </td>
                                    <td className="px-6 py-4">
                                       <div className="flex items-center gap-3">
                                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm ${['bg-indigo-500', 'bg-purple-500', 'bg-blue-500', 'bg-emerald-500', 'bg-orange-500'][parseInt(driver.id.replace(/\D/g, '') || '0') % 5]
                                             }`}>
                                             {driver.name.charAt(0)}
                                          </div>
                                          <div>
                                             <p className="font-bold text-slate-800 dark:text-white text-sm group-hover:text-indigo-700 dark:group-hover:text-indigo-400">{driver.name}</p>
                                             <p className="text-[10px] text-slate-400 font-bold uppercase">{driver.vehiclePlate || 'Sem Veículo'}</p>
                                          </div>
                                       </div>
                                    </td>
                                    <td className="px-6 py-4">{getStatusBadge(driver.status)}</td>
                                    <td className="px-6 py-4">
                                       <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                                          <i className="lni lni-timer text-slate-300 dark:text-slate-600"></i>
                                          {driver.lastTestTime}
                                       </div>
                                    </td>
                                    <td className="px-6 py-4">
                                       <div className="flex items-center gap-2" title={`${driver.streakDays} dias sem incidentes`}>
                                          <i className="lni lni-fire text-orange-500"></i>
                                          <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{driver.streakDays}</span>
                                       </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                       <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                          <button
                                             onClick={() => {
                                                if (driver.lat && driver.lng) {
                                                   setMapCenter([driver.lat, driver.lng]);
                                                   setActiveTab('map');
                                                   addToast(`Focando em ${driver.name}`, 'info');
                                                } else {
                                                   addToast("Localização não disponível para este motorista.", "warning");
                                                }
                                             }}
                                             className="w-8 h-8 flex items-center justify-center bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:scale-110 transition-all shadow-sm"
                                             title="Ver no Mapa"
                                          >
                                             <i className="lni lni-map-marker"></i>
                                          </button>
                                          <button
                                             onClick={() => startTelemedicine(driver)}
                                             className="w-8 h-8 flex items-center justify-center bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/50 hover:scale-110 transition-all shadow-sm"
                                             title="Iniciar Telemedicina"
                                          >
                                             <i className="lni lni-video"></i>
                                          </button>
                                          <button
                                             onClick={() => setSelectedDriver(driver)}
                                             className="w-8 h-8 flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 hover:scale-110 transition-all shadow-sm"
                                             title="Ver Detalhes"
                                          >
                                             <i className="lni lni-eye"></i>
                                          </button>
                                       </div>
                                    </td>
                                 </tr>
                              )))}
                        </tbody>
                     </table>
                  </div>
               </div>
            )}

            {/* AUDIT TAB */}
            {activeTab === 'audit' && (
               <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden animate-in fade-in transition-colors">
                  <table className="w-full text-left">
                     <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                        <tr className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                           <th className="px-6 py-4">Data/Hora</th>
                           <th className="px-6 py-4">Nível</th>
                           <th className="px-6 py-4">Usuário</th>
                           <th className="px-6 py-4">Evento</th>
                           <th className="px-6 py-4">Detalhes</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {MOCK_AUDIT_LOGS.map(log => (
                           <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                              <td className="px-6 py-4 text-xs font-mono text-slate-500 dark:text-slate-400">{log.timestamp}</td>
                              <td className="px-6 py-4">
                                 <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide border ${log.severity === 'critical' ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900' :
                                    log.severity === 'warning' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900' :
                                       'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900'
                                    }`}>
                                    {log.severity}
                                 </span>
                              </td>
                              <td className="px-6 py-4 font-bold text-sm text-slate-700 dark:text-slate-300">{log.actorName}</td>
                              <td className="px-6 py-4">
                                 <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">{log.action}</span>
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400 truncate max-w-xs" title={log.details}>{log.details}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            )}

            {/* SETTINGS TAB */}
            {activeTab === 'settings' && (
               <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-sm border border-slate-100 dark:border-slate-800 max-w-3xl animate-in fade-in transition-colors">
                  <h3 className="font-bold text-xl mb-8 text-slate-800 dark:text-white flex items-center gap-3">
                     <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
                        <i className="lni lni-cog text-slate-600 dark:text-slate-400"></i>
                     </div>
                     Configurações do Protocolo
                  </h3>

                  <div className="space-y-8">
                     <div>
                        <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-2">Bateria de Testes Obrigatória</label>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                           Selecione os testes que compõem o índice de prontidão diário. Alterações refletem imediatamente no App do Motorista.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                           {[
                              { type: TestType.PVT, label: 'PVT (Vigilância)', icon: 'lni-timer' },
                              { type: TestType.KSS, label: 'Escala KSS (Sonolência)', icon: 'lni-night' },
                              { type: TestType.GONOGO, label: 'Go/No-Go (Inibição)', icon: 'lni-traffic-light' },
                              { type: TestType.CTT, label: 'Rastreamento (Coordenação)', icon: 'lni-target' },
                              { type: TestType.CORSI, label: 'Corsi (Memória)', icon: 'lni-grid-alt' },
                              { type: TestType.DIVIDED, label: 'Atenção Dividida', icon: 'lni-layers' },
                              { type: TestType.VOICE, label: 'Biomarcador Vocal', icon: 'lni-mic' },
                           ].map(t => (
                              <label key={t.type} className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all duration-200 group ${tenant.settings.requiredTests.includes(t.type) ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800 shadow-sm' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'}`}>
                                 <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${tenant.settings.requiredTests.includes(t.type) ? 'bg-indigo-600 border-indigo-600' : 'bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600'}`}>
                                    {tenant.settings.requiredTests.includes(t.type) && <i className="lni lni-checkmark text-white text-xs"></i>}
                                 </div>
                                 <input
                                    type="checkbox"
                                    checked={tenant.settings.requiredTests.includes(t.type)}
                                    onChange={() => toggleTestRequirement(t.type)}
                                    className="hidden"
                                 />
                                 <div className="flex items-center gap-3">
                                    <i className={`lni ${t.icon} text-lg ${tenant.settings.requiredTests.includes(t.type) ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`}></i>
                                    <span className={`text-sm font-bold ${tenant.settings.requiredTests.includes(t.type) ? 'text-indigo-900 dark:text-indigo-200' : 'text-slate-600 dark:text-slate-300'}`}>{t.label}</span>
                                 </div>
                              </label>
                           ))}
                        </div>
                     </div>

                     <div className="p-6 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700">
                        <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-4">Regras de Bloqueio (TMS)</label>
                        <label className="flex items-center justify-between cursor-pointer group">
                           <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Bloquear ignição automaticamente se Status = INAPTO</span>
                           <div className="relative">
                              <input
                                 type="checkbox"
                                 className="sr-only peer"
                                 checked={tenant.settings.blockOnFail}
                                 onChange={() => { }} // Mock only
                              />
                              <div className={`w-14 h-7 bg-slate-200 dark:bg-slate-600 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500`}></div>
                           </div>
                        </label>
                     </div>

                     <div>
                        <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-2">Sensibilidade do Algoritmo (PVT)</label>
                        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                           <div className="flex justify-between text-xs font-bold text-slate-400 uppercase mb-2">
                              <span>Conservador (&gt;600ms)</span>
                              <span>Rigoroso (&gt;300ms)</span>
                           </div>
                           <input
                              type="range"
                              min="300"
                              max="800"
                              step="50"
                              className="w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                              value={tenant.settings.fatigueThreshold}
                           />
                           <div className="text-center mt-4">
                              <span className="inline-block bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 font-mono font-bold px-4 py-2 rounded-lg text-lg">
                                 {tenant.settings.fatigueThreshold} ms
                              </span>
                           </div>
                        </div>
                     </div>

                     <div className="pt-6 border-t border-slate-100 dark:border-slate-700">
                        <Button onClick={() => addToast('Configurações salvas e propagadas para a frota.', 'success')}>
                           Salvar Alterações
                        </Button>
                     </div>
                  </div>
               </div>
            )}
         </main>
      </div>
   );
};