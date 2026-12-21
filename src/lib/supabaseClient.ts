import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(raw: string): string {
  let url = raw.trim();
  // Strip accidental API sub-paths and trailing slashes
  url = url.replace(/\/(rest|auth|realtime|storage)\/v1\/?$/i, '');
  url = url.replace(/\/+$/, '');
  return url;
}

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() || '';

export const isDashboardUrlMistake = supabaseUrl.includes('supabase.com/dashboard');

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabasePublishableKey) &&
  !supabaseUrl.includes('YOUR_PROJECT_REF') &&
  !supabasePublishableKey.includes('YOUR_SUPABASE_');

export const supabase: SupabaseClient | null = isSupabaseConfigured && !isDashboardUrlMistake
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;
