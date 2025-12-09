
// Centraliza o acesso a variáveis de ambiente para evitar espalhar "import.meta.env" pelo código.
// Isso facilita a migração caso você mude de Vite para Webpack ou Next.js no futuro.

interface Config {
  GEMINI_API_KEY: string;
  API_BASE_URL: string;
  IS_DEV: boolean;
  APP_VERSION: string;
}

const getEnv = (key: string, defaultValue: string = ''): string => {
  // Suporte duplo para Vite (import.meta.env) e ambientes tradicionais (process.env)
  // @ts-ignore
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    // @ts-ignore
    return import.meta.env[key] || defaultValue;
  }
  // @ts-ignore
  if (typeof process !== 'undefined' && process.env) {
    // @ts-ignore
    return process.env[key] || defaultValue;
  }
  return defaultValue;
};

export const config: Config = {
  // No Vite, variáveis de ambiente devem começar com VITE_ para serem expostas ao cliente
  GEMINI_API_KEY: getEnv('VITE_GEMINI_API_KEY', ''), 
  
  // URL do seu Backend (quando você criar um)
  API_BASE_URL: getEnv('VITE_API_BASE_URL', 'http://localhost:3000'),
  
  IS_DEV: getEnv('MODE') === 'development' || getEnv('NODE_ENV') === 'development',
  APP_VERSION: '1.0.0'
};
