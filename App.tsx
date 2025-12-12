import React, { useState, useEffect } from 'react';
import { JitsiMeeting } from '@jitsi/react-sdk';
import { TestType, ReadinessStatus, AnyTestResult, FatigueAnalysis, HeartRateSample, PVTResult, User, Tenant, Training, DVIRResult, WeatherContext, SafetyReport } from './types';
import { io, Socket } from 'socket.io-client';
import { PVTTest } from './components/PVTTest';
import { KSSTest } from './components/KSSTest';
import { GoNoGoTest } from './components/GoNoGoTest';
import { CTTTest } from './components/CTTTest';
import { CorsiTest } from './components/CorsiTest';
import { DividedAttentionTest } from './components/DividedAttentionTest';
import { VoiceTest } from './components/VoiceTest';
import { FaceIDModal } from './components/FaceIDModal';
import { DVIRChecklist } from './components/DVIRChecklist';
import { GamificationWidget } from './components/GamificationWidget';
import { SOSButton } from './components/SOSButton';
import { Button } from './components/Button';
import { HistoryChart } from './components/HistoryChart';
import { LoginScreen } from './components/LoginScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { SleepScheduler } from './components/SleepScheduler';
import { SafetyPauseModal } from './components/SafetyPauseModal';
import { AnalysisService } from './services/analysisService';
import api from './services/api';
import { QRCodePass } from './components/QRCodePass';


import { offlineService } from './services/offlineService';
import { fetchLocalWeather } from './services/weatherService';
import { useUI } from './contexts/UIContext';

const App: React.FC = () => {
  // Hooks
  const { addToast, theme, toggleTheme } = useUI();

  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentTenant, setCurrentTenant] = useState<Tenant | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);

  // Helper to get simple feedback from result
  const getTestFeedback = (testType: TestType): { label: string, color: string, bg: string } | null => {
    // Find latest result for this type
    const result = [...history].reverse().find(h => h.testType === testType);
    if (!result) return null;

    const analysis = AnalysisService.analyzeFatigue(result);
    // analysis.fatigueLevel can be 'Baixo', 'Médio', 'Alto', 'Crítico'

    switch (analysis.fatigueLevel) {
      case 'Baixo': return { label: 'Ótimo', color: 'text-emerald-600', bg: 'bg-emerald-100' };
      case 'Médio': return { label: 'Regular', color: 'text-amber-600', bg: 'bg-amber-100' };
      case 'Alto': return { label: 'Ruim', color: 'text-orange-600', bg: 'bg-orange-100' };
      case 'Crítico': return { label: 'Reprovado', color: 'text-rose-600', bg: 'bg-rose-100' };
      default: return { label: 'Concluído', color: 'text-slate-600', bg: 'bg-slate-100' };
    }
  };

  // App Global State
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [pendingSync, setPendingSync] = useState(0);
  const [weather, setWeather] = useState<WeatherContext | null>(null);

  // Driver App State
  const [view, setView] = useState<'dashboard' | 'test-select' | 'analysis' | 'face-id' | 'dvir'>('dashboard');
  const [activeTest, setActiveTest] = useState<TestType | null>(null);
  const [status, setStatus] = useState<ReadinessStatus>(ReadinessStatus.FIT);
  const [history, setHistory] = useState<AnyTestResult[]>([]);
  const [heartRate, setHeartRate] = useState<HeartRateSample[]>([]);
  const [currentAnalysis, setCurrentAnalysis] = useState<FatigueAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastTestResult, setLastTestResult] = useState<AnyTestResult | null>(null);
  const [journeyStarted, setJourneyStarted] = useState(false);

  // Modal States
  const [showSafetyPause, setShowSafetyPause] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  const [incomingCall, setIncomingCall] = useState<{ callId: string, driverId: string, managerId: string } | null>(null);

  // Initialize Data
  // Ref to track current user without triggering re-renders in effect
  const currentUserRef = React.useRef<User | null>(null);

  useEffect(() => {
    currentUserRef.current = currentUser;
    if (currentUser && currentUser.currentStatus) {
      setStatus(currentUser.currentStatus);
    }
  }, [currentUser]);

  // Initialize Data
  useEffect(() => {
    setPendingSync(offlineService.getPendingCount());

    // Restore Session from Supabase & LocalStorage
    const restoreSession = async () => {
      const userStr = localStorage.getItem('rd_user');
      const tenantStr = localStorage.getItem('rd_tenant');
      const historyStr = localStorage.getItem('rd_session_history');

      if (userStr && tenantStr) {
        setCurrentUser(JSON.parse(userStr));
        setCurrentTenant(JSON.parse(tenantStr));
        if (historyStr) {
          setHistory(JSON.parse(historyStr));
        }
        addToast('Sessão restaurada.', 'info');
      }
    };
    restoreSession();

    // Connect to Socket
    const newSocket = io(import.meta.env.VITE_API_URL || 'http://localhost:4000');
    setSocket(newSocket);

    // 3. Listen for Incoming Calls
    newSocket.on('incomingCall', (data: { callId: string, driverId: string, managerId: string }) => {
      // Only show if it matches current driver
      const user = currentUserRef.current;
      if (user && data.driverId === user.id) {
        addToast('📞 CHAMADA DE VÍDEO CHEGANDO...', 'warning');
        setIncomingCall(data);
      }
    });

    return () => {
      newSocket.close();
      newSocket.off('incomingCall');
    }
  }, []); // Remove currentUser dependency to avoid loop, we check state in handler or ref trigger

  // Location Tracking
  // Optimize: Use refs to avoid restarting watcher on state changes
  const statusRef = React.useRef(status);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    // Only start if we have a user ID and socket, and user is a DRIVER
    if (!currentUser?.id || !socket || currentUser.role !== 'DRIVER') return;

    const driverId = currentUser.id;
    let lastWeatherUpdate = 0;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        // 1. Update Weather (Throttle: every 15 mins or significant distance - simulated here by time)
        const now = Date.now();
        if (now - lastWeatherUpdate > 15 * 60 * 1000) {
          fetchLocalWeather(latitude, longitude).then(setWeather);
          lastWeatherUpdate = now;
        }

        // 2. Emit to Backend (for Fleet Map)
        // Use refs to get latest state without restarting the effect
        socket.emit('updateLocation', {
          driverId: driverId,
          lat: latitude,
          lng: longitude,
          status: statusRef.current
        });
      },
      (error) => console.log('Location Error:', error),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 1000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [currentUser?.id, socket]); // Only restart if User ID changes (login/logout) or socket reconnects

  // Proactive Permissions (Location Only)
  useEffect(() => {
    // Just trigger the prompt if not already granted
    navigator.geolocation.getCurrentPosition(() => { }, () => { });
  }, []);

  // Mock Driver Trainings
  const [myTrainings, setMyTrainings] = useState<Training[]>([
    { id: 'tr1', title: 'Política de Fadiga', description: 'Revisão semestral obrigatória.', assignedDate: '2023-10-01', dueDate: '2023-11-01', completed: true },
    { id: 'tr2', title: 'Direção Defensiva', description: 'Módulo noturno.', assignedDate: '2023-11-01', dueDate: '2023-12-01', completed: false }
  ]);

  // Mock Heart Rate simulation
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'DRIVER') return;
    const interval = setInterval(() => {
      setHeartRate(prev => {
        const newSample = { bpm: 60 + Math.random() * 20, timestamp: Date.now() };
        return [...prev, newSample].slice(-20);
      });
    }, 2000);
    return () => clearInterval(interval);
  }, [currentUser]);

  // Auth Handlers
  const handleLogin = (user: User, tenant: Tenant) => {
    setCurrentUser(user);
    setCurrentTenant(tenant);
    setCurrentUser(user);
    setCurrentTenant(tenant);
    if (user.currentStatus) {
      setStatus(user.currentStatus);
    }
    addToast(`Bem-vindo, ${user.name}!`, 'success');
  };

  // Persistence for History
  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem('rd_session_history', JSON.stringify(history));
    }
  }, [history]);

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentTenant(null);
    localStorage.removeItem('rd_user');
    localStorage.removeItem('rd_tenant');
    localStorage.removeItem('rd_session_history'); // Clear history on logout
    // supabase.auth.signOut(); // We can add this if we want full signout
    setView('dashboard');
    setHistory([]);
    setStatus(ReadinessStatus.FIT);
    setJourneyStarted(false);
    addToast('Sessão encerrada.', 'info');
  };

  // --- JOURNEY & TEST FLOW ---

  const initiateJourney = () => {
    setView('face-id');
  };

  const handleFaceSuccess = () => {
    addToast('Identidade confirmada.', 'success');
    setView('dvir');
  };

  const handleDVIRComplete = (result: DVIRResult) => {
    handleTestComplete(result, false);

    // Logic Correction 1: Block Journey on DVIR Failure
    if (result.passed) {
      setJourneyStarted(true);
      addToast('Veículo liberado para operação.', 'success');
    } else {
      setJourneyStarted(false);
      addToast('Veículo BLOQUEADO por segurança. Contacte o gestor.', 'error');
    }
    setView('dashboard');
  };

  const handleEndJourney = () => {
    // Logic 2: End Journey Button
    setJourneyStarted(false);
    setStatus(ReadinessStatus.FIT);
    setActiveTest(null);
    setLastTestResult(null);
    addToast('Jornada encerrada com sucesso.', 'success');
  };

  const startTest = (type: TestType) => {
    setActiveTest(type);
  };

  const handleTestComplete = async (result: AnyTestResult, showAnalysis = true) => {
    if (currentUser && currentTenant) {
      result.driverId = currentUser.id;
      result.tenantId = currentTenant.id;

      if (result.testType !== TestType.DVIR) {
        setCurrentUser(prev => prev ? {
          ...prev,
          xp: prev.xp + 50,
          streak: prev.streak + (result.testType === TestType.PVT ? 1 : 0)
        } : null);
      }
    }

    if (isOfflineMode) {
      offlineService.saveToQueue(result);
      setPendingSync(offlineService.getPendingCount());
      addToast('Resultado salvo localmente (Offline)', 'info');
      // Offline fallback attempts logic could go here, but complex.
      // We will assume offline doesn't block immediately unless critical.
    } else {
      // Online: Wait for backend analysis/status update
      try {
        const response: any = await api.post('/test-results', result); // Assuming this is how we save
        // response.data should contain { currentStatus, failedAttempts, analysis } from service return
        const backendStatus = response.data.currentStatus as ReadinessStatus;
        const attempts = response.data.failedAttempts;

        if (backendStatus) setStatus(backendStatus);

        // Update User Context with new status
        setCurrentUser(prev => prev ? { ...prev, currentStatus: backendStatus, failedAttempts: attempts } : null);

        if (backendStatus === ReadinessStatus.UNFIT) {
          addToast('BLOQUEIO: Limite de tentativas excedido.', 'error');
        } else if (attempts > 0 && attempts < 3) {
          addToast(`Atenção: Tentativa ${attempts}/3 falhou. Tente novamente.`, 'warning');
        }

      } catch (e) {
        console.error("Failed to sync result immediately", e);
      }
    }

    setLastTestResult(result);
    setHistory(prev => [...prev, result]);
    setActiveTest(null);

    // Local Analysis (Visual Feedback only if needed, but backend is authority)
    const analysis = AnalysisService.analyzeFatigue(result);
    setCurrentAnalysis(analysis);
    setIsAnalyzing(false);

    if (showAnalysis) {
      setView('analysis');
      setIsAnalyzing(true);
      setTimeout(() => setIsAnalyzing(false), 500);
    }
  };

  const cancelTest = () => {
    setActiveTest(null);
    setView('dashboard');
    addToast('Teste cancelado.', 'info');
  };

  const toggleOffline = async () => {
    const newState = !isOfflineMode;
    setIsOfflineMode(newState);
    if (newState) {
      addToast('Modo Offline Ativado.', 'warning');
    } else {
      const synced = await offlineService.syncNow();
      if (synced > 0) {
        addToast(`${synced} registros sincronizados!`, 'success');
        setPendingSync(0);
      } else {
        addToast('Online. Nenhum dado pendente.', 'success');
      }
    }
  };

  // SOS Handler
  const handleSOS = () => {
    if (socket && currentUser) {
      socket.emit('sendAlert', {
        driverId: currentUser.id,
        type: 'SOS',
        message: `SOS ACIONADO POR ${currentUser.name}!`,
        timestamp: new Date().toISOString()
      });
    }
    addToast(`ALERTA SOS ENVIADO! Ajudar a caminho.`, 'error');
  };

  const handleSafetyPauseConfirm = (report: SafetyReport) => {
    console.log("Safety Pause Reported:", report);
    setStatus(ReadinessStatus.PAUSED);
    setShowSafetyPause(false);
    addToast("Pausa registrada. Gestor notificado.", 'info');
  };

  const renderTestButton = (type: TestType, icon: string, label: string, colorClass: string, isRequired: boolean) => {
    const isCompleted = history.some(h => h.testType === type);
    const feedback = getTestFeedback(type);

    return (
      <button
        onClick={() => startTest(type)}
        disabled={!journeyStarted || status === ReadinessStatus.PAUSED}
        className={`group relative p-4 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border transition-all duration-200 flex flex-col items-center gap-3 text-center active:scale-95
            ${isCompleted ? feedback?.label === 'Reprovado' || feedback?.label === 'Ruim' ? 'border-amber-200 ring-2 ring-amber-50 dark:ring-amber-900/20' : 'border-emerald-500 ring-2 ring-emerald-50 dark:ring-emerald-900/20 shadow-emerald-100' :
            isRequired ? 'border-indigo-200 dark:border-indigo-900 ring-2 ring-indigo-50 dark:ring-indigo-900/20 shadow-indigo-100 dark:shadow-none' : 'border-slate-100 dark:border-slate-700 hover:border-slate-200 dark:hover:border-slate-600'}
            ${(!journeyStarted || status === ReadinessStatus.PAUSED) ? 'opacity-50 grayscale cursor-not-allowed' : 'hover:shadow-md hover:-translate-y-1'}
        `}
      >
        {isCompleted && (
          <span className={`absolute -top-2 -right-2 ${feedback?.label === 'Reprovado' ? 'bg-rose-500' : 'bg-emerald-500'} text-white w-6 h-6 flex items-center justify-center rounded-full shadow-md z-20 animate-in zoom-in`}>
            <i className={`lni ${feedback?.label === 'Reprovado' ? 'lni-close' : 'lni-checkmark'} font-bold`}></i>
          </span>
        )}

        {isRequired && !isCompleted && (
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[9px] font-black tracking-wider px-2 py-0.5 rounded-full shadow-sm z-10">
            OBRIGATÓRIO
          </span>
        )}
        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors group-hover:bg-opacity-20
             ${isCompleted && feedback ? `${feedback.bg} ${feedback.color} dark:${feedback.bg.replace('100', '900')} dark:${feedback.color.replace('600', '300')}` :
            colorClass.replace('text-', 'bg-').replace('600', '50').replace('500', '50') + ' dark:bg-opacity-10'}
        `}>
          <i className={`lni ${icon} text-2xl ${isCompleted ? feedback?.color : colorClass}`}></i>
        </div>
        <span className={`text-xs font-bold group-hover:text-slate-900 dark:group-hover:text-white ${isCompleted ? feedback?.color : 'text-slate-700 dark:text-slate-300'}`}>{label}</span>
        {isCompleted && feedback && <span className={`text-[10px] font-black uppercase tracking-wide ${feedback.color}`}>{feedback.label}</span>}
      </button>
    )
  };

  // --- RENDER LOGIC ---

  if (!currentUser || !currentTenant) return <LoginScreen onLogin={handleLogin} />;
  if (currentUser.role === 'MANAGER' || currentUser.role === 'ADMIN') return <AdminDashboard user={currentUser} tenant={currentTenant} onLogout={handleLogout} />;

  // Modal Views
  if (view === 'face-id') return (
    <FaceIDModal
      currentUser={currentUser}
      onSuccess={handleFaceSuccess}
      onCancel={() => setView('dashboard')}
    />
  );
  if (view === 'dvir') return <DVIRChecklist onComplete={handleDVIRComplete} onCancel={() => setView('dashboard')} />;

  if (activeTest) {
    switch (activeTest) {
      case TestType.PVT: return <PVTTest onComplete={(r) => handleTestComplete({ ...r, testType: TestType.PVT })} onCancel={cancelTest} />;
      case TestType.KSS: return <KSSTest onComplete={handleTestComplete} onCancel={cancelTest} />;
      case TestType.GONOGO: return <GoNoGoTest onComplete={handleTestComplete} onCancel={cancelTest} />;
      case TestType.CTT: return <CTTTest onComplete={handleTestComplete} onCancel={cancelTest} />;
      case TestType.CORSI: return <CorsiTest onComplete={handleTestComplete} onCancel={cancelTest} />;
      case TestType.DIVIDED: return <DividedAttentionTest onComplete={handleTestComplete} onCancel={cancelTest} />;
      case TestType.VOICE: return <VoiceTest onComplete={handleTestComplete} onCancel={cancelTest} />;
    }
  }

  // Analysis View
  if (view === 'analysis') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 flex flex-col">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-100 dark:border-slate-800 flex-1 flex flex-col animate-in slide-in-from-bottom-4 transition-colors">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-xl text-slate-800 dark:text-white">Resultado da Análise</h3>
            <button onClick={() => setView('dashboard')} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-800 p-2 rounded-full">
              <i className="lni lni-close text-xl"></i>
            </button>
          </div>

          {isAnalyzing ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
              <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-indigo-600 border-slate-100 dark:border-slate-800 mb-6"></div>
              <p className="text-lg font-medium">Calculando pontuação...</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col space-y-6">
              {currentAnalysis && (
                <>
                  <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-full border border-slate-200 dark:border-slate-700 self-start">
                    <div className="w-2 h-2 rounded-full bg-slate-400"></div>
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{lastTestResult?.testType}</span>
                    {isOfflineMode && <span className="text-xs font-bold text-amber-600 border-l border-slate-300 pl-2 ml-1">OFFLINE</span>}
                  </div>

                  <div className="space-y-4">
                    <div className={`p-6 rounded-2xl border-l-8 shadow-sm ${currentAnalysis.fatigueLevel === 'Baixo' ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-500' : 'bg-amber-50 dark:bg-amber-900/20 border-amber-500'}`}>
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${currentAnalysis.fatigueLevel === 'Baixo' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-800 dark:text-emerald-300' : 'bg-amber-100 text-amber-600 dark:bg-amber-800 dark:text-amber-300'}`}>
                          <i className={`lni ${currentAnalysis.fatigueLevel === 'Baixo' ? 'lni-checkmark' : 'lni-warning'} text-xl`}></i>
                        </div>
                        <span className={`font-black text-xl uppercase ${currentAnalysis.fatigueLevel === 'Baixo' ? 'text-emerald-900 dark:text-emerald-400' : 'text-amber-900 dark:text-amber-400'}`}>Risco {currentAnalysis.fatigueLevel}</span>
                      </div>
                      <p className={`text-sm font-medium leading-relaxed ${currentAnalysis.fatigueLevel === 'Baixo' ? 'text-emerald-800 dark:text-emerald-200' : 'text-amber-800 dark:text-amber-200'}`}>{currentAnalysis.details}</p>
                    </div>

                    <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-6 rounded-2xl shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4 opacity-10">
                        <i className="lni lni-bulb text-6xl text-slate-900 dark:text-white"></i>
                      </div>
                      <div className="font-bold text-xs text-slate-400 uppercase tracking-widest mb-2">Recomendação da IA</div>
                      <p className="font-bold text-lg text-slate-800 dark:text-white">{currentAnalysis.recommendation}</p>
                    </div>
                  </div>
                </>
              )}
              <div className="mt-auto">
                <Button onClick={() => setView('dashboard')} variant="secondary" className="shadow-lg shadow-slate-200/50 dark:shadow-none dark:bg-slate-700 dark:text-white dark:border-slate-600">Voltar ao Painel</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Dashboard (Driver)
  const requiredTests = currentTenant.settings?.requiredTests || [];
  const isTestRequired = (t: TestType) => requiredTests.includes(t);

  return (
    <div className="min-h-screen pb-24 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-sans transition-colors duration-300">

      {/* Sticky Header with Blur */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800 px-6 py-4 flex justify-between items-center transition-all">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 dark:shadow-none">
            <i className="lni lni-protection text-xl"></i>
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-800 dark:text-white tracking-tight leading-none">ReadyDriver</h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mt-1">{currentTenant.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className="w-9 h-9 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-indigo-600 transition-colors"
          >
            <i className={`lni ${theme === 'light' ? 'lni-night' : 'lni-sun'}`}></i>
          </button>
          <button
            onClick={toggleOffline}
            className={`h-9 px-3 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${isOfflineMode ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300' : 'bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800'}`}
          >
            <i className={`lni ${isOfflineMode ? 'lni-cloud-sync' : 'lni-cloud-check'} text-lg`}></i>
            {isOfflineMode ? 'OFF' : 'ON'}
          </button>
          {pendingSync > 0 && (
            <span className="w-6 h-6 bg-amber-500 text-white rounded-full flex items-center justify-center text-xs font-bold animate-pulse shadow-md">
              {pendingSync}
            </span>
          )}
          <button onClick={handleLogout} className="w-9 h-9 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-900/50 dark:hover:text-rose-400 transition-colors">
            <i className="lni lni-exit"></i>
          </button>
        </div>
      </header>

      <main className="p-6 space-y-8">

        {/* Modals */}
        {showSafetyPause && <SafetyPauseModal onConfirm={handleSafetyPauseConfirm} onCancel={() => setShowSafetyPause(false)} />}
        {showQRCode && currentUser && <QRCodePass user={currentUser} onClose={() => setShowQRCode(false)} />}

        <GamificationWidget user={currentUser} />

        {/* Status Card */}
        <div className={`relative p-8 rounded-3xl shadow-xl overflow-hidden transition-all duration-500 text-white ${status === ReadinessStatus.FIT ? 'bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-emerald-200 dark:shadow-none' :
          status === ReadinessStatus.WARNING ? 'bg-gradient-to-br from-amber-500 to-amber-700 shadow-amber-200 dark:shadow-none' :
            status === ReadinessStatus.PAUSED ? 'bg-gradient-to-br from-indigo-500 to-indigo-700 shadow-indigo-200 dark:shadow-none' : 'bg-gradient-to-br from-rose-500 to-rose-700 shadow-rose-200 dark:shadow-none'
          }`}>
          {/* Background Pattern */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-black/10 rounded-full -ml-10 -mb-10 blur-xl"></div>

          <div className="relative z-10">
            <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-white/80 text-xs font-bold uppercase tracking-widest mb-1 opacity-80">Status Atual</p>
                <h2 className="text-4xl font-black tracking-tight">{status}</h2>
              </div>
              <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-inner border border-white/10">
                <i className={`lni text-3xl ${status === ReadinessStatus.FIT ? 'lni-checkmark' :
                  status === ReadinessStatus.PAUSED ? 'lni-pause' : 'lni-warning'
                  }`}></i>
              </div>
            </div>

            {!journeyStarted ? (
              <Button onClick={initiateJourney} className="mt-2 !bg-white !text-slate-900 !py-4 !text-sm !font-black !shadow-lg hover:!scale-[1.02] transition-transform">
                <i className="lni lni-rocket mr-2"></i> INICIAR JORNADA
              </Button>
            ) : (
              <div className="flex flex-col gap-2 mt-4">
                <div className="bg-black/20 rounded-xl p-3 flex items-center gap-3 backdrop-blur-md">
                  <i className="lni lni-eye text-xl"></i>
                  <p className="text-xs font-bold opacity-90">Monitoramento Ativo: Mantenha o foco.</p>
                </div>

                {status === ReadinessStatus.FIT && (
                  <Button onClick={() => setShowQRCode(true)} className="!bg-white/20 !backdrop-blur-md !border-2 !border-white/50 !text-white !py-3 !text-xs !font-black hover:!bg-white/30">
                    <i className="lni lni-qr-code mr-2"></i> PASSE DIGITAL
                  </Button>
                )}

                <Button onClick={handleEndJourney} className="!bg-rose-500/80 !backdrop-blur-md !border-2 !border-rose-400 !text-white !py-3 !text-xs !font-black hover:!bg-rose-600/90 shadow-lg">
                  <i className="lni lni-power-switch mr-2"></i> ENCERRAR JORNADA
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Safety Actions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Weather Widget */}
          {weather && (
            <div className={`p-5 rounded-3xl border flex items-center justify-between relative overflow-hidden transition-colors ${weather.riskFactor === 'High' ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-900' : 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-900'}`}>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Meteorologia</span>
                  {weather.riskFactor !== 'Low' && <span className="text-[9px] font-black bg-white dark:bg-slate-800 px-2 py-0.5 rounded-full border dark:border-slate-700 shadow-sm text-slate-800 dark:text-white">RISCO {weather.riskFactor}</span>}
                </div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-white">{weather.conditionText}</h3>
                <p className="text-2xl font-black text-slate-700 dark:text-slate-200 mt-1">{weather.temp}°<span className="text-base font-normal text-slate-500">C</span></p>
              </div>
              <div className="text-5xl opacity-80 filter drop-shadow-sm grayscale-0">
                {weather.isRaining ? '🌧' : weather.conditionCode > 3 ? '☁️' : '☀️'}
              </div>
            </div>
          )}

          {/* Safety Pause Button */}
          <button
            onClick={() => setShowSafetyPause(true)}
            className="group bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 p-5 rounded-3xl flex items-center justify-between hover:bg-amber-100 dark:hover:bg-amber-900/30 hover:border-amber-200 transition-all active:scale-95"
          >
            <div className="text-left">
              <h3 className="text-amber-950 dark:text-amber-100 font-bold text-sm mb-1 group-hover:text-amber-900">Relatar Insegurança</h3>
              <p className="text-amber-700/80 dark:text-amber-200/70 text-xs font-medium">Não se sente bem? Pare agora.</p>
            </div>
            <div className="w-12 h-12 bg-amber-200 dark:bg-amber-800 rounded-full flex items-center justify-center text-amber-800 dark:text-amber-100 shadow-sm group-hover:bg-amber-300 transition-colors">
              <i className="lni lni-hand text-xl"></i>
            </div>
          </button>
        </div>

        {/* Sleep Scheduler */}
        <SleepScheduler />

        {/* Test Grid */}
        <div>
          <div className="flex items-center justify-between mb-4 px-1">
            <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
              <i className="lni lni-list text-indigo-600 dark:text-indigo-400"></i>
              Protocolo Cognitivo
            </h3>
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-full">
              {requiredTests.length} Obrigatórios
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
            {renderTestButton(TestType.PVT, 'lni-timer', 'PVT', 'text-indigo-600', isTestRequired(TestType.PVT))}
            {renderTestButton(TestType.VOICE, 'lni-mic', 'Voz', 'text-cyan-500', isTestRequired(TestType.VOICE))}
            {renderTestButton(TestType.KSS, 'lni-night', 'KSS', 'text-blue-500', isTestRequired(TestType.KSS))}
            {renderTestButton(TestType.GONOGO, 'lni-traffic-light', 'Go/No-Go', 'text-emerald-500', isTestRequired(TestType.GONOGO))}
            {renderTestButton(TestType.CTT, 'lni-target', 'Rastreio', 'text-rose-500', isTestRequired(TestType.CTT))}
            {renderTestButton(TestType.CORSI, 'lni-grid-alt', 'Memória', 'text-amber-500', isTestRequired(TestType.CORSI))}
            {renderTestButton(TestType.DIVIDED, 'lni-layers', 'Multitarefa', 'text-purple-500', isTestRequired(TestType.DIVIDED))}
          </div>
        </div>

        {/* Trainings */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 relative overflow-hidden transition-colors">
          <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
            <i className="lni lni-graduation text-8xl text-indigo-600 dark:text-indigo-400"></i>
          </div>
          <h3 className="font-bold text-lg mb-4 text-slate-800 dark:text-white flex items-center gap-2 relative z-10">
            <i className="lni lni-graduation text-indigo-600 dark:text-indigo-400"></i>
            Treinamentos
          </h3>
          <div className="space-y-3 relative z-10">
            {myTrainings.map(tr => (
              <div key={tr.id} className="p-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl flex items-center justify-between hover:bg-white dark:hover:bg-slate-700/80 hover:shadow-md transition-all group">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${tr.completed ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400' : 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400'}`}>
                    <i className={`lni ${tr.completed ? 'lni-checkmark' : 'lni-lock'}`}></i>
                  </div>
                  <div>
                    <p className="font-bold text-slate-700 dark:text-slate-200 text-sm group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition-colors">{tr.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{tr.description}</p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-md text-[10px] font-black uppercase ${tr.completed ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800' : 'bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800'}`}>
                  {tr.completed ? 'Concluído' : 'Pendente'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 transition-colors">
          <h3 className="font-bold text-lg mb-4 text-slate-800 dark:text-white">Histórico de Performance (PVT)</h3>
          <HistoryChart history={history.filter(h => h.testType === TestType.PVT) as PVTResult[]} />
        </div>
      </main>
      <SOSButton onTrigger={handleSOS} />
      {/* Incoming Call Modal */}
      {incomingCall && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center animate-in zoom-in duration-300">

          <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent flex justify-between z-10 pointer-events-none">
            <div className="text-white">
              <h3 className="font-bold text-lg">Chamada de Emergência</h3>
              <p className="text-sm opacity-80">Gestor de Frota</p>
            </div>
          </div>

          <JitsiMeeting
            roomName={`ReadyDriver-Call-${incomingCall.callId}`}
            configOverwrite={{
              startWithAudioMuted: false,
              disableDeepLinking: true,
              startWithVideoMuted: false,
              prejoinPageEnabled: false
            }}
            userInfo={{
              displayName: currentUser?.name || 'Motorista',
              email: 'driver@readydriver.com'
            }}
            interfaceConfigOverwrite={{
              TOOLBAR_BUTTONS: ['microphone', 'camera', 'hangup', 'tileview'],
              FILM_STRIP_ONLY: false,
              SHOW_JITSI_WATERMARK: false
            }}
            getIFrameRef={(iframeRef) => { iframeRef.style.height = '100%'; }}
          />

          <div className="absolute bottom-8 left-0 right-0 flex justify-center z-10">
            <button
              onClick={() => setIncomingCall(null)}
              className="bg-rose-600 hover:bg-rose-700 text-white rounded-full p-6 shadow-xl active:scale-95 transition-transform"
            >
              <i className="lni lni-phone text-3xl"></i>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;