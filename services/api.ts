import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
});

// Add a request interceptor to include the JWT token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('supabase.auth.token'); // Adjust key based on Supabase Auth
    // Note: If using Supabase JS Client mostly, we might get the session from there.
    // For now, assuming we store the session token manually or via a standard key.

    // Actually, let's grab the token from the current session if available in localStorage
    // Usually Supabase stores it as `sb-<project-ref>-auth-token`
    // For this implementation, let's assume the user will login via the UI and we save `access_token`

    const storedSession = localStorage.getItem('session');
    if (storedSession) {
        const session = JSON.parse(storedSession);
        if (session?.access_token) {
            config.headers.Authorization = `Bearer ${session.access_token}`;
        }
    }

    return config;
});

export const UserService = {
    getAll: async () => {
        const response = await api.get('/users');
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
