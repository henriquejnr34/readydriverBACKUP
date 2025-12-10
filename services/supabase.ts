
import { createClient } from '@supabase/supabase-js';

// These environment variables must be set in .env
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Missing Supabase configuration. Authentication will fail.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
