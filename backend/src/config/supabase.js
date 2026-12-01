import { createClient } from '@supabase/supabase-js';
import env, { isSupabaseConfigured } from './env.js';

let supabaseAdminClient = null;

/**
 * Returns the singleton Supabase service-role client for backend database and
 * private storage operations. Never expose this client or key to the frontend.
 */
export function getSupabaseAdmin() {
  if (!isSupabaseConfigured()) {
    const err = new Error(
      'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.'
    );
    err.statusCode = 503;
    err.code = 'SUPABASE_NOT_CONFIGURED';
    throw err;
  }

  if (!supabaseAdminClient) {
    supabaseAdminClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return supabaseAdminClient;
}
