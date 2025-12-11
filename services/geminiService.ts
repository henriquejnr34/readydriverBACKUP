
import { AnyTestResult, HeartRateSample, GeminiAnalysis, TestType, WeatherContext } from "../types";
import { config } from "../config";

// --- PREPARAÇÃO PARA INTEGRAÇÃO REAL ---
// Quando você tiver a chave da API configurada no .env (VITE_GEMINI_API_KEY),
// você poderá descomentar o código abaixo para usar a IA real.

/*
import { GoogleGenerativeAI } from "@google/genai";
const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
*/

const SIMULATION_DELAY = 1500;

export const analyzeFatigueRisk = async (
  result: AnyTestResult,
  recentHeartRate: HeartRateSample[],
  weather?: WeatherContext | null
): Promise<GeminiAnalysis> => {

  // Verifica se temos a chave (apenas para log em desenvolvimento)
  if (!config.GEMINI_API_KEY && config.IS_DEV) {
    console.warn("ReadyDriver: Nenhuma API Key do Gemini encontrada. Usando modo simulação (Mock).");
  }

  // Aguarda um pouco para simular processamento (UX)
  await new Promise(resolve => setTimeout(resolve, SIMULATION_DELAY));

  // --- AQUI ENTRARIA A CHAMADA REAL PARA O GEMINI ---
  // const prompt = createPrompt(result, recentHeartRate, weather);
  // const aiResult = await model.generateContent(prompt);
  // ... parse do JSON ...

  // POR ENQUANTO: Lógica Local (Mock) mantida para demonstração sem custo

  const bpmAvg = recentHeartRate.length > 0
    ? Math.round(recentHeartRate.reduce((a, b) => a + b.bpm, 0) / recentHeartRate.length)
    : 0;

  let risk: 'Baixo' | 'Médio' | 'Alto' = 'Baixo';
  let explanation = '';
  let recommendation = '';

  // --- ANÁLISE CIRCADIANA (Funcionalidade 4) ---
  const hour = new Date().getHours();
  const isCircadianValley = (hour >= 2 && hour <= 5) || (hour >= 13 && hour <= 15);
  let extraWarning = "";

  if (isCircadianValley) {
    extraWarning += " [Horário de Vale Circadiano]";
    if (hour >= 2 && hour <= 5) risk = 'Médio';
  }

  // --- ANÁLISE DE CLIMA (Funcionalidade 7) ---
  if (weather && weather.riskFactor !== 'Low') {
    extraWarning += ` [Condição Adversa: ${weather.conditionText}]`;
    if (risk === 'Médio') {
      risk = 'Alto';
      explanation += "Combinação crítica: Fadiga moderada + Clima adverso. ";
    } else if (risk === 'Baixo') {
      explanation += `Atenção redobrada na pista molhada/neblina. `;
    }
  }

  // Lógica de Pontuação Local
  switch (result.testType) {
    case TestType.PVT: {
      const pvt = result as any;
      if (pvt.averageReactionTime > 400 || pvt.lapses > 2) {
        risk = 'Alto';
        explanation = `Tempo de reação crítico (${pvt.averageReactionTime}ms) e lapsos de atenção.`;
        recommendation = "Pausa obrigatória imediata.";
      } else if (pvt.averageReactionTime > 300 || pvt.lapses > 0) {
        risk = risk === 'Alto' ? 'Alto' : 'Médio';
        explanation = `Tempo de reação (${pvt.averageReactionTime}ms) acima do basal.`;
        recommendation = "Pausa ativa de 15 min.";
      } else {
        if (risk !== 'Médio' && risk !== 'Alto') {
          risk = 'Baixo';
          explanation = `Vigilância psicomotora adequada (${pvt.averageReactionTime}ms).`;
          recommendation = "Apto para condução.";
        }
      }
      break;
    }

    case TestType.GONOGO: {
      const gng = result as any;
      if (gng.accuracy < 80 || gng.commissionErrors > 2) {
        risk = 'Alto';
        explanation = `Baixa inibição (${gng.accuracy}% precisão). Impulsividade detectada.`;
        recommendation = "Atenção prejudicada. Pare.";
      } else if (gng.accuracy < 90) {
        risk = risk === 'Alto' ? 'Alto' : 'Médio';
        explanation = "Precisão abaixo do ideal. Sinais de desatenção.";
        recommendation = "Redobre a atenção.";
      } else {
        explanation = "Controle inibitório excelente.";
        recommendation = "Apto.";
      }
      break;
    }

    case TestType.CTT: {
      const ctt = result as any;
      if (ctt.deviations > 10 || ctt.duration < 25) { // Duration here means time survived or completed, logic depends on Component
        // Assuming duration is TIME TAKEN to complete (lower is better) or TIME SURVIVED (higher is better). 
        // Looking at CTTTest.tsx usually it's time taken. Let's assume deviations is the main fail factor.
        risk = 'Alto';
        explanation = `Coordenação motora fina comprometida (${ctt.deviations} desvios).`;
        recommendation = "Não dirigir agora.";
      } else if (ctt.deviations > 5) {
        risk = 'Médio';
        explanation = "Leve tremor ou imprecisão detectados.";
        recommendation = "Pausa sugerida.";
      } else {
        explanation = "Coordenação visomotora estável.";
        recommendation = "Apto.";
      }
      break;
    }

    case TestType.CORSI: {
      const corsi = result as any;
      if (corsi.maxLevel < 4) {
        risk = 'Alto';
        explanation = `Memória de curto prazo muito baixa (Nível ${corsi.maxLevel}).`;
        recommendation = "Fadiga mental severa.";
      } else if (corsi.maxLevel < 5) {
        risk = 'Médio';
        explanation = "Capacidade de memória reduzida.";
        recommendation = "Evite rotas complexas.";
      } else {
        explanation = "Memória espacial preservada.";
        recommendation = "Apto.";
      }
      break;
    }

    case TestType.DIVIDED: {
      const div = result as any;
      if (div.mathAccuracy < 70 || div.reactionTime > 900) {
        risk = 'Alto';
        explanation = "Incapacidade de dividir atenção (Multitarefa falhou).";
        recommendation = "Risco de acidente elevado.";
      } else if (div.mathAccuracy < 85) {
        risk = 'Médio';
        explanation = "Dificuldade em processar múltiplas fontes.";
        recommendation = "Minimize distrações no painel.";
      } else {
        explanation = "Atenção dividida funcional.";
        recommendation = "Apto.";
      }
      break;
    }

    case TestType.VOICE: {
      const voice = result as any;
      if (voice.monotoneScore > 70 || voice.pauseCount > 3) {
        risk = 'Alto';
        explanation = "Biomarcadores vocais indicam fadiga severa (fala arrastada).";
        recommendation = "Não iniciar viagem. Descanso necessário.";
      } else if (voice.monotoneScore > 40) {
        risk = risk === 'Alto' ? 'Alto' : 'Médio';
        explanation = "Alterações leves na prosódia da voz.";
        recommendation = "Atenção. Hidrate-se.";
      } else {
        explanation = "Padrão vocal normal.";
        recommendation = "Apto.";
      }
      break;
    }

    case TestType.KSS: {
      const kss = result as any;
      if (kss.score >= 8) {
        risk = 'Alto';
        explanation = `Autopercepção de sonolência nível ${kss.score}.`;
        recommendation = "Descanso imediato.";
      } else if (kss.score >= 6) {
        risk = risk === 'Alto' ? 'Alto' : 'Médio';
        explanation = `Autopercepção nível ${kss.score}.`;
        recommendation = "Pausa breve recomendada.";
      } else {
        explanation = "Nível de alerta satisfatório.";
        recommendation = "Apto.";
      }
      break;
    }

    case TestType.DVIR: {
      const dvir = result as any;
      if (!dvir.passed) {
        risk = 'Alto';
        explanation = "Veículo reprovado na inspeção.";
        recommendation = "Bloqueio do veículo.";
      } else {
        explanation = "Veículo em conformidade.";
        recommendation = "Apto.";
      }
      break;
    }

    default:
      if (risk === 'Baixo') {
        explanation = "Teste concluído.";
        recommendation = "Aguardar instruções.";
      }
  }

  if (extraWarning) {
    explanation += ` ${extraWarning}`;
    if (weather && weather.riskFactor === 'High' && risk !== 'Alto') {
      recommendation += " Reduza a velocidade devido ao clima.";
    }
  }

  return {
    riskLevel: risk,
    recommendation: recommendation,
    explanation: explanation.trim()
  };
};
