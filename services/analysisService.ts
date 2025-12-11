import { AnyTestResult, TestType, FatigueAnalysis } from '../types';

export const AnalysisService = {
    analyzeFatigue: (result: AnyTestResult): FatigueAnalysis => {
        let score = 0; // 0-100 Fatigue Score
        let detailsArr: string[] = [];


        // 1. PVT Analysis (Psychomotor Vigilance Task)
        if (result.testType === TestType.PVT) {
            const data = result as any; // Cast to access specific fields
            if (data.averageReactionTime) {
                const pvtAvg = data.averageReactionTime;
                if (pvtAvg < 300) {
                    score += 0;
                } else if (pvtAvg < 400) {
                    score += 20;
                    detailsArr.push("Tempo de reação levemente lento.");
                } else if (pvtAvg < 500) {
                    score += 50;
                    detailsArr.push("Tempo de reação moderadamente lento.");
                } else {
                    score += 80;
                    detailsArr.push("Tempo de reação perigosamente lento!");
                }
            }
            if (data.lapses && data.lapses > 2) {
                score += 30;
                detailsArr.push("Múltiplos lapsos de atenção detectados.");
            }
        }

        // 2. KSS Analysis (Karolinska Sleepiness Scale)
        if (result.testType === TestType.KSS) {
            const data = result as any;
            if (data.score >= 7) {
                score += 40;
                detailsArr.push("Relato subjetivo de alta sonolência (KSS 7+).");
            } else if (data.score >= 5) {
                score += 10;
            }
        }

        // 3. Voice Analysis
        if (result.testType === TestType.VOICE) {
            const data = result as any;
            if (data.monotoneScore > 70) {
                score += 40;
                detailsArr.push("Voz monótona detectada (possível fadiga).");
            }
            if (data.pauseCount > 3) {
                score += 20;
                detailsArr.push("Muitas pausas na fala detectadas.");
            }
        }

        // 4. CTT (Tracking) Analysis
        if (result.testType === TestType.CTT) {
            const data = result as any;
            // Short duration means they lost control quickly
            if (data.duration < 10) {
                score += 60;
                detailsArr.push("Falha crítica no teste de rastreamento motor.");
            } else if (data.duration < 20) {
                score += 30;
                detailsArr.push("Dificuldade em manter rastreamento estável.");
            }
        }

        // 5. Divided Attention Analysis
        if (result.testType === TestType.DIVIDED) {
            const data = result as any;
            if (data.mathAccuracy < 50) {
                score += 40;
                detailsArr.push("Erro grave na contagem mental (atenção dividida falhou).");
            }
            if (data.reactionTime > 1000) {
                score += 20;
                detailsArr.push("Reação lenta a estímulos visuais.");
            }
        }

        // 3. Circadian Rhythm (Time of Day)
        const currentHour = new Date().getHours();
        if (currentHour >= 2 && currentHour <= 5) {
            score += 20;
            detailsArr.push("Horário de risco biológico (Janela Circadiana).");
        }

        // Determine Level
        let level: FatigueAnalysis['fatigueLevel'] = 'Baixo';
        let recommendation = "Apto para iniciar jornada.";

        if (score >= 80) {
            level = 'Crítico';
            recommendation = "INAPTO. Risco iminente de acidente. Descanso obrigatório.";
        } else if (score >= 50) {
            level = 'Alto';
            recommendation = "Alerta: Fadiga significativa. Pausa recomendada.";
        } else if (score >= 30) {
            level = 'Médio';
            recommendation = "Atenção: Sinais leves de cansaço.";
        }

        return {
            fatigueLevel: level,
            confidence: 0.95, // Algorithmic confidence is high
            recommendation,
            details: detailsArr.join(" ") || "Nenhum sinal significativo de fadiga detectado."
        };
    }
};
