import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
});

// Add a request interceptor to include the JWT token
api.interceptors.request.use(async (config) => {
    // Attempt to get the session from Supabase Client (if imported, else check localStorage)
    // For simplicity, we check the standard Supabase local storage key
    // The key format is `sb-<project-ref>-auth-token`

    // However, since we might assume the token is set via defaults in LoginScreen, let's also check that.
    // If not set, let's check localStorage.

    if (!config.headers.Authorization) {
        // Try to find the token in localStorage (Supabase default)
        const keys = Object.keys(localStorage);
        const supabaseKey = keys.find(k => k.startsWith('sb-') && k.endsWith('-auth-token'));

        if (supabaseKey) {
            const sessionStr = localStorage.getItem(supabaseKey);
            if (sessionStr) {
                const session = JSON.parse(sessionStr);
                if (session.access_token) {
                    config.headers.Authorization = `Bearer ${session.access_token}`;
                }
            }
        }
    }
    return config;
});

export const UserService = {
    getAll: async () => {
        const response = await api.get('/users');
        return response.data;
    },
    register: async (data: any) => {
        const response = await api.post('/users/register', data);
        return response.data;
    }
};

export const VehicleService = {
    getAll: async () => {
        const response = await api.get('/vehicles');
        return response.data;
    }
};

export default api;
