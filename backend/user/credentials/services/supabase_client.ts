import { createClient } from '@supabase/supabase-js';
const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
const key = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
function safeConfig() {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && parsed.pathname === '/' && !parsed.search && !parsed.hash
      && key.startsWith('sb_publishable_');
  } catch { return false; }
}
export const configured = safeConfig();
const client = configured ? createClient(url, key, { auth: {
  flowType: 'pkce', detectSessionInUrl: false, persistSession: true, autoRefreshToken: true,
} }) : null;
export function auth() {
  if (!client) throw new Error('Authentication is unavailable.');
  return client.auth;
}
