/**
 * LAYER 4 — SUPABASE PERSISTENCE & DIAGNOSTIC INTEGRATION
 * Uses server-side service_role credentials exclusively (never exposed to browser).
 * Diagnoses: NOT_CONFIGURED, PAUSED, AUTH_ERROR, SCHEMA_MISSING, UNREACHABLE, ACTIVE.
 */

import { createClient } from '@supabase/supabase-js';

export const DOCUMENTS_BUCKET = 'academic-documents';

const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
const supabaseKey = serviceRoleKey || anonKey;

let supabaseClient = null;
let cachedHealth = { expiresAt: 0, value: null };
let bucketVerifiedUntil = 0;

/**
 * Lightweight timeout + idempotent GET transient retry wrapper for Supabase HTTP requests.
 */
async function resilientSupabaseFetch(input, init = {}) {
  const method = (init.method || 'GET').toUpperCase();
  const maxAttempts = method === 'GET' || method === 'HEAD' ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(input, {
        ...init,
        signal: init.signal || controller.signal,
      });
      clearTimeout(timeout);
      if (attempt < maxAttempts && [502, 503, 504].includes(response.status)) {
        await new Promise((r) => setTimeout(r, 150 * attempt));
        continue;
      }
      return response;
    } catch (err) {
      clearTimeout(timeout);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 150 * attempt));
        continue;
      }
      throw err;
    }
  }
}

if (supabaseUrl && supabaseKey) {
  try {
    supabaseClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      db: {
        schema: 'public',
      },
      global: {
        fetch: resilientSupabaseFetch,
      },
    });
    console.log(
      `[Supabase] Server client initialized (${serviceRoleKey ? 'service_role' : 'anon'} mode) for: ${supabaseUrl}`
    );
  } catch (err) {
    console.error('[Supabase] Failed to initialize client:', err.message);
  }
} else {
  console.log(
    '[Supabase] Not configured in .env (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing).'
  );
}

export { supabaseClient };
export const isSupabaseServiceConfigured = Boolean(supabaseClient && serviceRoleKey);

export function invalidateSupabaseHealthCache() {
  cachedHealth = { expiresAt: 0, value: null };
}

/**
 * Ensures the private academic-documents Storage bucket exists when Supabase is active.
 */
export async function ensurePrivateDocumentsBucket(force = false) {
  if (!supabaseClient) return { ok: false, reason: 'Supabase client not configured.' };
  if (!force && Date.now() < bucketVerifiedUntil) {
    return { ok: true, cached: true };
  }
  try {
    const { data: buckets, error: listErr } = await supabaseClient.storage.listBuckets();
    if (listErr) {
      return { ok: false, reason: listErr.message };
    }

    const existing = (buckets || []).find((b) => b.id === DOCUMENTS_BUCKET || b.name === DOCUMENTS_BUCKET);
    if (existing) {
      if (existing.public) {
        await supabaseClient.storage.updateBucket(DOCUMENTS_BUCKET, { public: false });
      }
      bucketVerifiedUntil = Date.now() + 60 * 1000;
      return { ok: true, bucket: existing };
    }

    const { data: created, error: createErr } = await supabaseClient.storage.createBucket(DOCUMENTS_BUCKET, {
      public: false,
      fileSizeLimit: 26214400, // 25 MB
    });
    if (createErr) {
      return { ok: false, reason: createErr.message };
    }
    bucketVerifiedUntil = Date.now() + 60 * 1000;
    return { ok: true, bucket: created };
  } catch (err) {
    return { ok: false, reason: err.message };
  }
}

/**
 * Diagnostics probe: Checks URL, keys, Postgres tables, and private Storage bucket.
 * Short 20s TTL cache when healthy eliminates 3 extra HTTP round trips per API request.
 */
export async function testSupabaseConnection(options = {}) {
  const force = typeof options === 'boolean' ? options : Boolean(options?.force);
  if (!force && cachedHealth.value && Date.now() < cachedHealth.expiresAt) {
    return cachedHealth.value;
  }

  const timestamp = new Date().toISOString();

  if (!supabaseUrl || !supabaseKey) {
    return {
      configured: false,
      active: false,
      storageReady: false,
      schemaReady: false,
      status: 'NOT_CONFIGURED',
      url: supabaseUrl || 'Not configured',
      message:
        'Supabase environment variables (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) are not set in .env.',
      timestamp,
      manualSteps: [
        '1. Open https://supabase.com/dashboard and select (or create) your Faculty Guard project.',
        '2. If the project shows a "Project is paused" banner, click "Restore project" and wait ~90 seconds.',
        '3. Open Project Settings -> Data API / API Keys.',
        '4. Copy your Project URL into SUPABASE_URL (and VITE_SUPABASE_URL) in .env.',
        '5. Copy your service_role key into SUPABASE_SERVICE_ROLE_KEY in .env (server-only, never VITE_).',
        '6. Copy your anon key into SUPABASE_ANON_KEY and VITE_SUPABASE_ANON_KEY in .env.',
        '7. Run the SQL migration in supabase/migrations/001_faculty_guard_schema.sql inside Supabase SQL Editor.',
      ],
    };
  }

  if (!supabaseClient) {
    return {
      configured: true,
      active: false,
      storageReady: false,
      schemaReady: false,
      status: 'UNREACHABLE',
      url: supabaseUrl,
      message: 'Supabase client could not be initialized from the supplied credentials.',
      timestamp,
    };
  }

  try {
    const startTime = Date.now();
    // Run table + bucket probes in parallel (eliminates serial RTT chain)
    const [docsProbe, deptsProbe, bucketCheck] = await Promise.all([
      supabaseClient.from('documents').select('id').limit(1),
      supabaseClient.from('departments').select('id').limit(1),
      ensurePrivateDocumentsBucket(force),
    ]);

    const { error: docsErr, status: httpStatus } = docsProbe;
    const { error: deptsErr } = deptsProbe;
    const error = docsErr || deptsErr;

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
          storageReady: false,
          schemaReady: false,
          status: 'PAUSED',
          url: supabaseUrl,
          latencyMs,
          message: 'Your Supabase project is currently paused due to free-tier inactivity.',
          timestamp,
          manualSteps: [
            '1. Open https://supabase.com/dashboard and sign in.',
            '2. Select your paused Faculty Guard project.',
            '3. Click "Restore project" on the paused project banner.',
            '4. Wait 60–90 seconds for PostgreSQL and Storage to finish resuming.',
            '5. Reload Faculty Guard.',
          ],
        };
      }

      if (isAuthError) {
        return {
          configured: true,
          active: false,
          storageReady: false,
          schemaReady: false,
          status: 'AUTH_ERROR',
          url: supabaseUrl,
          latencyMs,
          message: `Supabase rejected the configured API key: ${error.message}`,
          timestamp,
          manualSteps: [
            'Verify SUPABASE_SERVICE_ROLE_KEY in .env matches Project Settings -> API in the Supabase dashboard.',
          ],
        };
      }

      if (
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        msg.includes('does not exist') ||
        msg.toLowerCase().includes('could not find the table') ||
        msg.toLowerCase().includes('schema cache')
      ) {
        const bucketCheck = await ensurePrivateDocumentsBucket();
        return {
          configured: true,
          active: true,
          storageReady: bucketCheck.ok,
          schemaReady: false,
          bucket: DOCUMENTS_BUCKET,
          status: 'SCHEMA_MISSING',
          url: supabaseUrl,
          latencyMs,
          message:
            'Supabase is online, but the Faculty Guard tables have not been created yet.',
          timestamp,
          manualSteps: [
            '1. Open your Supabase project -> SQL Editor.',
            '2. Paste and run supabase/migrations/001_faculty_guard_schema.sql.',
            '3. Refresh Faculty Guard.',
          ],
        };
      }

      return {
        configured: true,
        active: false,
        storageReady: false,
        schemaReady: false,
        status: 'UNREACHABLE',
        url: supabaseUrl,
        latencyMs,
        message: `Supabase query error: ${error.message}`,
        timestamp,
      };
    }

    const activePayload = {
      configured: true,
      active: true,
      schemaReady: true,
      storageReady: bucketCheck.ok,
      bucket: DOCUMENTS_BUCKET,
      url: supabaseUrl,
      latencyMs,
      status: 'ACTIVE',
      message: bucketCheck.ok
        ? 'Supabase database and private document storage are active.'
        : `Supabase database is active, but Storage bucket check returned: ${bucketCheck.reason}`,
      timestamp,
    };
    cachedHealth = {
      expiresAt: Date.now() + 20 * 1000,
      value: activePayload,
    };
    return activePayload;
  } catch (err) {
    const isNetworkError =
      err.code === 'ENOTFOUND' ||
      err.code === 'ETIMEDOUT' ||
      err.message?.toLowerCase().includes('fetch failed');
    return {
      configured: true,
      active: false,
      storageReady: false,
      schemaReady: false,
      status: isNetworkError ? 'UNREACHABLE' : 'PAUSED',
      url: supabaseUrl,
      message: `Cannot reach Supabase (${err.message}). The project may be paused or the URL is incorrect.`,
      timestamp,
      manualSteps: [
        '1. Open https://supabase.com/dashboard and confirm your project is Active (not Paused).',
        '2. Verify SUPABASE_URL in .env matches your project URL.',
      ],
    };
  }
}
