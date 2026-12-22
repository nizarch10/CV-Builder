import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Null when Supabase is not configured: the app then works for guests only.
 * PKCE keeps tokens out of URLs; `/auth/callback` exchanges the returned code itself.
 */
export const supabase: SupabaseClient | null = url && key
  ? createClient(url, key, { auth: { flowType: 'pkce', detectSessionInUrl: false } })
  : null;

const NEXT_KEY = 'proof:auth-next';

/** Where Supabase sends people back to after email links and OAuth. */
export function authRedirectUrl(next?: string) {
  if (next) sessionStorage.setItem(NEXT_KEY, next);
  return process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${location.origin}/auth/callback`;
}

export function takeAuthNext() {
  const next = sessionStorage.getItem(NEXT_KEY);
  sessionStorage.removeItem(NEXT_KEY);
  return next && /^\/(?![\/\\])/.test(next) ? next : '/dashboard';
}
