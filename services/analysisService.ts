
// ReadyDriver Analysis Service (Algorithmic)
// Replaces Google Gemini AI with deterministic logic for speed and reliability.

export interface TestResultData {
    pvtAvg?: number; // Reaction time in ms
    pvtLapses?: number;
    kssScore?: number; // 1-9
    answers?: string[]; // Voice answers
}

export interface AnalysisResult {
    fatigueLevel: 'Baixo' | 'Médio' | 'Alto' | 'Crítico';
    confidence: number;
    recommendation: string;
    details: string;
}

export const AnalysisService = {
    analyzeFatigue: (data: TestResultData): AnalysisResult => {
        let score = 0; // 0-100 Fatigue Score
        let detailsArr: string[] = [];

        // 1. PVT Analysis (Psychomotor Vigilance Task)
        if (data.pvtAvg) {
            if (data.pvtAvg < 300) {
                score += 0;
            } else if (data.pvtAvg < 400) {
                score += 20;
                detailsArr.push("Tempo de reação levemente lento.");
            } else if (data.pvtAvg < 500) {
                score += 50;
                detailsArr.push("Tempo de reação moderadamente lento.");
            } else {
                score += 80;
                detailsArr.push("Tempo de reação perigosamente lento!");
            }

            if (data.pvtLapses && data.pvtLapses > 2) {
                score += 30;
                detailsArr.push("Múltiplos lapsos de atenção detectados.");
            }
        }

        // 2. KSS Analysis (Karolinska Sleepiness Scale)
        if (data.kssScore) {
            if (data.kssScore >= 7) {
                score += 40;
                detailsArr.push("Relato subjetivo de alta sonolência (KSS 7+).");
            } else if (data.kssScore >= 5) {
                score += 10;
            }
        }

        // 3. Circadian Rhythm (Time of Day)
        const currentHour = new Date().getHours();
        if (currentHour >= 2 && currentHour <= 5) {
            score += 20;
            detailsArr.push("Horário de risco biológico (Janela Circadiana).");
        }

        // Determine Level
        let level: AnalysisResult['fatigueLevel'] = 'Baixo';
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
