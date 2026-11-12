/**
 * LAYER 4 — SUPABASE PERSISTENCE & DIAGNOSTIC INTEGRATION
 * Purpose: Safe Supabase client initialization, connection verification, and paused-project diagnostics.
 * Preserves existing data; fails gracefully with human-actionable guidance if paused.
 */

import { createClient } from '@supabase/supabase-js';

// Server-side credentials (preferred: SERVICE_ROLE_KEY for administrative queries; fallback: ANON_KEY)
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

let supabaseClient = null;

if (supabaseUrl && supabaseKey) {
  try {
    supabaseClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      db: {
        schema: 'public'
      }
    });
    console.log(`[Supabase] Client initialized for: ${supabaseUrl}`);
  } catch (err) {
    console.error('[Supabase] Failed to initialize client:', err.message);
  }
} else {
  console.log('[Supabase] Not configured in .env (SUPABASE_URL or SUPABASE_KEY missing). Application running with in-memory persistence.');
}

export { supabaseClient };

/**
 * Diagnostics probe: Tests whether the Supabase database is active, paused, or unreachable.
 * @returns {Promise<{
 *   configured: boolean,
 *   active: boolean,
 *   status: 'NOT_CONFIGURED' | 'ACTIVE' | 'PAUSED' | 'UNREACHABLE' | 'AUTH_ERROR',
 *   message: string,
 *   url: string,
 *   timestamp: string,
 *   manualSteps?: string[]
 * }>}
 */
export async function testSupabaseConnection() {
  const timestamp = new Date().toISOString();

  if (!supabaseUrl || !supabaseKey) {
    return {
      configured: false,
      active: false,
      status: 'NOT_CONFIGURED',
      url: supabaseUrl || 'None',
      message: 'Supabase credentials are not configured in .env (SUPABASE_URL and SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY required).',
      timestamp,
      manualSteps: [
        'Open your Supabase dashboard at https://supabase.com/dashboard',
        'Select your Faculty Guard project',
        'Go to Project Settings -> API',
        'Copy the Project URL and Project API Key (anon or service_role)',
        'Paste them into your .env file as SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY'
      ]
    };
  }

  if (!supabaseClient) {
    return {
      configured: true,
      active: false,
      status: 'UNREACHABLE',
      url: supabaseUrl,
      message: 'Supabase client failed to initialize.',
      timestamp
    };
  }

  try {
    const startTime = Date.now();
    // Test a basic lightweight query against documents or health check
    const { data, error, status: httpStatus } = await supabaseClient
      .from('documents')
      .select('count', { count: 'exact', head: true });

    const latencyMs = Date.now() - startTime;

    if (error) {
      const msg = error.message || '';
      const isPaused =
        msg.toLowerCase().includes('paused') ||
        httpStatus === 503 ||
        error.code === 'PGRST000' ||
        msg.toLowerCase().includes('project is paused') ||
        msg.toLowerCase().includes('inactive');

      const isAuthError =
        httpStatus === 401 ||
        httpStatus === 403 ||
        msg.toLowerCase().includes('jwt') ||
        msg.toLowerCase().includes('invalid api key');

      if (isPaused) {
        return {
          configured: true,
          active: false,
          status: 'PAUSED',
          url: supabaseUrl,
          latencyMs,
          message: 'Supabase project is PAUSED by Supabase due to inactivity on the free tier.',
          timestamp,
          manualSteps: [
            '1. Navigate to https://supabase.com/dashboard',
            '2. Select your paused project in the project list',
            '3. Click the "Restore Project" / "Resume Project" button on the banner',
            '4. Wait approximately 60-90 seconds while the Postgres instance is provisioned and warmed up',
            '5. Refresh Faculty Guard — data queries will automatically connect'
          ]
        };
      }

      if (isAuthError) {
        return {
          configured: true,
          active: false,
          status: 'AUTH_ERROR',
          url: supabaseUrl,
          latencyMs,
          message: `Supabase authentication rejected: ${error.message}`,
          timestamp,
          manualSteps: [
            'Verify your SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY in .env matches the API Settings in the Supabase Dashboard.'
          ]
        };
      }

      // If the table 'documents' simply doesn't exist yet, the connection is still alive!
      if (error.code === '42P01' || msg.includes('does not exist')) {
        return {
          configured: true,
          active: true,
          status: 'ACTIVE',
          url: supabaseUrl,
          latencyMs,
          message: 'Supabase connection is ACTIVE, but table "documents" is not yet created. Using fallback data layer.',
          timestamp
        };
      }

      return {
        configured: true,
        active: false,
        status: 'UNREACHABLE',
        url: supabaseUrl,
        latencyMs,
        message: `Supabase query failed: ${error.message}`,
        timestamp
      };
    }

    return {
      configured: true,
      active: true,
      status: 'ACTIVE',
      url: supabaseUrl,
      latencyMs,
      message: 'Supabase connection is ACTIVE and responsive.',
      timestamp
    };
  } catch (err) {
    const isNetworkError = err.code === 'ENOTFOUND' || err.code === 'ETIMEDOUT' || err.message?.includes('fetch failed');
    return {
      configured: true,
      active: false,
      status: isNetworkError ? 'UNREACHABLE' : 'PAUSED',
      url: supabaseUrl,
      message: `Failed to connect to Supabase: ${err.message}`,
      timestamp,
      manualSteps: [
        'Check internet connectivity and DNS resolution for your Supabase host URL',
        'Verify your project status on https://supabase.com/dashboard'
      ]
    };
  }
}
