/**
 * LAYER 2 — USER-SCOPED SHORT-TTL SERVER CACHE
 * Accelerates repeated Admin/HOD/Faculty dashboard and overview reads while strictly
 * isolating cache namespaces by (userId, role, department) and invalidating on mutations.
 * Never leaks across roles or replaces HTTP `Cache-Control: private, no-store` headers.
 */

class ScopedShortCache {
  constructor({ ttlMs = 15000, maxEntries = 400 } = {}) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.store = new Map();
    this.epoch = 1;
  }

  makeKey(user, scopeKey) {
    if (!user) return null;
    const deptKey = String(user.department || '').trim().toLowerCase();
    return `e${this.epoch}|${user.id || 'anon'}|${user.role || 'faculty'}|${deptKey}|${scopeKey}`;
  }

  get(user, scopeKey) {
    const key = this.makeKey(user, scopeKey);
    if (!key) return null;
    const hit = this.store.get(key);
    if (!hit) return null;
    if (Date.now() > hit.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return hit.value;
  }

  set(user, scopeKey, value, customTtlMs = null) {
    const key = this.makeKey(user, scopeKey);
    if (!key) return;
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + (customTtlMs || this.ttlMs),
    });
  }

  invalidateAll() {
    this.epoch += 1;
    this.store.clear();
  }
}

export const securityResponseCache = new ScopedShortCache({ ttlMs: 15000, maxEntries: 400 });
export const auditResponseCache = new ScopedShortCache({ ttlMs: 15000, maxEntries: 300 });
