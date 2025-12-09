import { AnyTestResult } from "../types";

const STORAGE_KEY = 'readydriver_offline_queue';

export const offlineService = {
  // Salvar resultado na fila local
  saveToQueue: (result: AnyTestResult): void => {
    try {
      const currentQueue = offlineService.getQueue();
      const updatedQueue = [...currentQueue, { ...result, isSynced: false }];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedQueue));
      console.log(`[OfflineService] Item salvo. Fila: ${updatedQueue.length}`);
    } catch (e) {
      console.error("Erro ao salvar offline:", e);
    }
  },

  // Recuperar fila
  getQueue: (): AnyTestResult[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  // Contar itens pendentes
  getPendingCount: (): number => {
    return offlineService.getQueue().length;
  },

  // Limpar fila (simula sync bem sucedido)
  clearQueue: (): void => {
    localStorage.removeItem(STORAGE_KEY);
  },

  // Simular sincronização com backend
  syncNow: async (): Promise<number> => {
    const queue = offlineService.getQueue();
    if (queue.length === 0) return 0;

    // Simular delay de rede
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Sucesso
    const count = queue.length;
    offlineService.clearQueue();
    return count;
  }
};