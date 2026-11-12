/**
 * UPSTASH REDIS CLIENT ABSTRACTION
 * Connects to Upstash Redis over REST (HTTPS) for serverless compatibility.
 * Provides fallback in-memory store if credentials are not yet configured in local development.
 */

import { Redis } from '@upstash/redis';

let client = null;
let isConfigured = false;

const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

if (redisUrl && redisToken && !redisUrl.includes('YOUR_') && !redisToken.includes('YOUR_')) {
  try {
    client = new Redis({
      url: redisUrl,
      token: redisToken,
    });
    isConfigured = true;
    console.log('[Redis] Connected to Upstash Redis via REST API');
  } catch (err) {
    console.error('[Redis] Failed to initialize Upstash Redis client:', err);
  }
}

// In-memory fallback adapter for local offline dev if Upstash credentials are not set
class InMemoryRedisFallback {
  constructor() {
    this.store = new Map();
    this.expiries = new Map();
  }

  async get(key) {
    const exp = this.expiries.get(key);
    if (exp && Date.now() > exp) {
      this.store.delete(key);
      this.expiries.delete(key);
      return null;
    }
    const val = this.store.get(key);
    return val !== undefined ? val : null;
  }

  async set(key, value, options = {}) {
    this.store.set(key, value);
    if (options.ex) {
      this.expiries.set(key, Date.now() + options.ex * 1000);
    } else {
      this.expiries.delete(key);
    }
    return 'OK';
  }

  async del(key) {
    const existed = this.store.delete(key);
    this.expiries.delete(key);
    return existed ? 1 : 0;
  }

  async incr(key) {
    const current = await this.get(key);
    const num = (parseInt(current, 10) || 0) + 1;
    this.store.set(key, num);
    return num;
  }

  async expire(key, seconds) {
    if (this.store.has(key)) {
      this.expiries.set(key, Date.now() + seconds * 1000);
      return 1;
    }
    return 0;
  }

  async ttl(key) {
    const exp = this.expiries.get(key);
    if (!exp) return -2;
    const remaining = Math.ceil((exp - Date.now()) / 1000);
    if (remaining <= 0) {
      this.store.delete(key);
      this.expiries.delete(key);
      return -2;
    }
    return remaining;
  }
}

if (!client) {
  client = new InMemoryRedisFallback();
  if (process.env.NODE_ENV === 'production') {
    console.warn('[Redis] CRITICAL: Running in production without UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN!');
  } else {
    console.log('[Redis] Local memory store active. Set UPSTASH_REDIS_REST_URL in .env to connect live Upstash Redis.');
  }
}

export const redis = client;
export const isUpstashConfigured = () => isConfigured;
export default redis;
