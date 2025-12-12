export enum TestType {
  PVT = 'PVT (Vigilância)',
  KSS = 'Escala KSS (Sonolência)',
  GONOGO = 'Go/No-Go (Inibição)',
  CTT = 'Rastreamento (Coordenação)',
  CORSI = 'Corsi (Memória)',
  DIVIDED = 'Atenção Dividida',
  DVIR = 'Inspeção Veicular',
  VOICE = 'Biomarcador Vocal'
}

export enum ReadinessStatus {
  FIT = 'APTO',
  WARNING = 'ATENÇÃO',
  UNFIT = 'INAPTO',
  PAUSED = 'PAUSA PREVENTIVA'
}

// Multitenancy & User Types
export type UserRole = 'DRIVER' | 'MANAGER' | 'ADMIN' | 'DOCTOR';

export interface TenantSettings {
  requiredTests: TestType[];
  fatigueThreshold: number; // ms
  blockOnFail: boolean;
}

export interface Tenant {
  id: string;
  name: string;
  logo?: string;
  primaryColor?: string;
  settings: TenantSettings;
}

// Gamification Types
export interface Badge {
  id: string;
  icon: string;
  name: string;
  description: string;
  obtainedAt?: string;
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  currentStatus?: ReadinessStatus;
  failedAttempts?: number; // Added field
  tenantId: string;
  avatar?: string;
  // Gamification Data
  level: number;
  xp: number;
  nextLevelXp: number;
  badges: Badge[];
  streak: number;
}

export interface BaseResult {
  timestamp: string;
  testType: TestType;
  driverId?: string; // Multitenant requirement
  tenantId?: string; // Multitenant requirement
  isSynced?: boolean; // Offline mode flag
}

export interface PVTResult extends BaseResult {
  averageReactionTime: number;
  lapses: number;
  falseStarts: number;
  fastestReaction?: number;
  slowestReaction?: number;
}

export interface KSSResult extends BaseResult {
  score: number; // 1-9
}

export interface GoNoGoResult extends BaseResult {
  accuracy: number; // %
  avgReactionTime: number;
  commissionErrors: number; // Tocou quando não devia
  omissionErrors: number; // Não tocou quando devia
}

export interface CTTResult extends BaseResult {
  duration: number; // Segundos que aguentou
  deviations: number;
}

export interface CorsiResult extends BaseResult {
  maxLevel: number; // Maior sequência lembrada
}

export interface DividedResult extends BaseResult {
  reactionTime: number;
  mathAccuracy: number; // ou counting accuracy
}

// Voice Analysis Types
export interface VoiceResult extends BaseResult {
  recordingUrl?: string; // Blob URL local
  speechDuration: number; // segundos
  pauseCount: number;
  monotoneScore: number; // 0-100 (quanto maior, mais monótona/cansada a voz)
}

// DVIR Types
export interface DVIRItem {
  id: string;
  label: string;
  status: 'ok' | 'fail';
  photoUrl?: string; // Simulada
}

export interface DVIRResult extends BaseResult {
  vehicleId: string;
  odometer: number;
  items: DVIRItem[];
  passed: boolean;
}

// Safety Pause (Funcionalidade 8)
export interface SafetyReport {
  timestamp: string;
  reason: string;
  description?: string;
}

export type AnyTestResult = PVTResult | KSSResult | GoNoGoResult | CTTResult | CorsiResult | DividedResult | DVIRResult | VoiceResult;

export interface HeartRateSample {
  bpm: number;
  timestamp: number;
}

// Weather Context
export interface WeatherContext {
  temp: number;
  conditionCode: number; // WMO code
  conditionText: string;
  isRaining: boolean;
  riskFactor: 'Low' | 'Medium' | 'High';
}

export interface FatigueAnalysis {
  fatigueLevel: 'Baixo' | 'Médio' | 'Alto' | 'Crítico';
  confidence: number;
  recommendation: string;
  details: string; // Was explanation
}

// --- NOVOS TIPOS ADMINISTRATIVOS ---

export interface AuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  action: string;
  details: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface Training {
  id: string;
  title: string;
  description: string;
  assignedDate: string;
  completed: boolean;
  dueDate: string;
}

export interface DriverProfile {
  id: string;
  name: string;
  license: string; // CNH
  phone: string;
  status: ReadinessStatus;
  lastTestTime: string;
  riskScore: number; // 0-100
  streakDays: number; // Dias consecutivos sem incidentes
  vehiclePlate?: string;
  isVehicleBlocked?: boolean;
  lat?: number; // Mock Lat
  lng?: number; // Mock Lng
  trainings: Training[];
}