/**
 * LAYER 1 — SCOPED CLIENT APPLICATION CACHE (PHASE 10)
 * Strictly partitions cached read-only summaries (departments, metadata, dashboard/report summaries)
 * by authenticated user identity (`userId:role:department`) and clears on logout or user switch.
 * Never caches private file binaries, signed download URLs, or passwords.
 */

const cacheStore = new Map();
let activeScopeKey = 'anon';

export function buildUserScopeKey(user) {
  if (!user || !user.id) return 'anon';
  return `${user.id}:${user.role || 'faculty'}:${(user.department || '').toLowerCase()}`;
}

export function syncCacheScope(user) {
  const nextScope = buildUserScopeKey(user);
  if (nextScope !== activeScopeKey) {
    cacheStore.clear();
    activeScopeKey = nextScope;
  }
}

export function clearScopedCache() {
  cacheStore.clear();
  activeScopeKey = 'anon';
}

export function getScopedCached(key) {
  const fullKey = `${activeScopeKey}::${key}`;
  const entry = cacheStore.get(fullKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cacheStore.delete(fullKey);
    return null;
  }
  return entry.value;
}

export function setScopedCached(key, value, ttlMs = 30000) {
  const fullKey = `${activeScopeKey}::${key}`;
  cacheStore.set(fullKey, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

export function invalidateScopedPrefix(prefix = '') {
  const fullPrefix = `${activeScopeKey}::${prefix}`;
  for (const k of cacheStore.keys()) {
    if (k.startsWith(fullPrefix)) {
      cacheStore.delete(k);
    }
  }
}
