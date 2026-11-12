/**
 * FRONTEND SUPABASE CLIENT
 * Safe browser client: uses import.meta.env.VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
 * Never exposes server-side service-role secrets.
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
