import { WeatherContext } from "../types";

export const fetchLocalWeather = async (lat: number, lng: number): Promise<WeatherContext | null> => {
  try {
    // Usando Open-Meteo (API gratuita e sem chave)
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`
    );
    const data = await response.json();

    if (!data.current_weather) return null;

    const w = data.current_weather;
    const code = w.weathercode;
    
    // Simplificação dos códigos WMO para risco viário
    // 0-3: Limpo/Nublado (Baixo)
    // 51-67: Chuva (Médio/Alto)
    // 71-77: Neve (Alto)
    // 95-99: Tempestade (Alto)
    
    let risk: 'Low' | 'Medium' | 'High' = 'Low';
    let text = 'Céu Limpo/Nublado';
    let isRaining = false;

    if (code >= 51 && code <= 67) {
        risk = 'Medium';
        text = 'Chuva Leve/Moderada';
        isRaining = true;
    } else if (code >= 80 && code <= 99) {
        risk = 'High';
        text = 'Chuva Forte/Tempestade';
        isRaining = true;
    } else if (code >= 71) {
        risk = 'High';
        text = 'Neve/Gelo na Pista';
        isRaining = true; // considera precipitação
    } else if (code === 45 || code === 48) {
        risk = 'Medium';
        text = 'Neblina/Nevoeiro';
    }

    return {
      temp: w.temperature,
      conditionCode: code,
      conditionText: text,
      isRaining,
      riskFactor: risk
    };
  } catch (error) {
    console.error("Weather fetch error:", error);
    return null;
  }
};