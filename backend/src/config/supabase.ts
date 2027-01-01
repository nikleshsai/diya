import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';
import { AppError } from '../middleware/error.middleware';

export type SupabaseConnectionStatus = 'not_configured' | 'reachable' | 'failed';

export interface SupabaseConnectivityResult {
  status: SupabaseConnectionStatus;
  configured: boolean;
  reachable: boolean;
  message: string;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}

function createServerSupabaseClient(): SupabaseClient | null {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Centralised server-side Supabase client (service role).
 * Remains null when Supabase credentials are not yet configured.
 */
export const supabaseAdmin: SupabaseClient | null = createServerSupabaseClient();

/**
 * Returns the initialised Supabase service-role client or throws a clear
 * operational error if Supabase is not configured.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  if (!supabaseAdmin) {
    throw new AppError(
      'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.',
      503,
      'SUPABASE_NOT_CONFIGURED'
    );
  }
  return supabaseAdmin;
}

/**
 * Performs a real network-level connectivity check against the configured
 * Supabase project without creating, reading, updating, or deleting table records.
 * Never exposes URLs or keys in returned messages or logs.
 */
export async function verifySupabaseConnection(
  timeoutMs = 5000
): Promise<SupabaseConnectivityResult> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !supabaseAdmin) {
    return {
      status: 'not_configured',
      configured: false,
      reachable: false,
      message: 'Supabase not configured: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.',
    };
  }

  const baseUrl = env.SUPABASE_URL.replace(/\/+$/, '');

  try {
    const response = await fetch(`${baseUrl}/rest/v1/`, {
      method: 'GET',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (response.ok) {
      return {
        status: 'reachable',
        configured: true,
        reachable: true,
        message: 'Supabase service is reachable.',
      };
    }

    return {
      status: 'failed',
      configured: true,
      reachable: false,
      message: `Supabase connection failed with HTTP status ${response.status}.`,
    };
  } catch (error) {
    const reason =
      error instanceof Error && error.name === 'TimeoutError'
        ? 'Request timed out.'
        : 'Network error while reaching Supabase.';
    return {
      status: 'failed',
      configured: true,
      reachable: false,
      message: `Supabase connection failed: ${reason}`,
    };
  }
}
