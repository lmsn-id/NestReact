import {
  advance,
  Counter,
  RateLimitRule,
  RateLimitStore,
} from './rate-limit.store.js';

/** Hanya untuk satu proses; hitungan hilang saat server restart. */
export class MemoryRateLimitStore implements RateLimitStore {
  private readonly counters = new Map<string, Counter>();

  hit(key: string, rule: RateLimitRule) {
    const now = Date.now();
    if (this.counters.size > 10_000) this.prune(now);
    const { next, result } = advance(this.counters.get(key), rule, now);
    this.counters.set(key, next);
    return Promise.resolve(result);
  }

  clear(key: string) {
    this.counters.delete(key);
    return Promise.resolve();
  }

  private prune(now: number) {
    for (const [key, { expiresAt }] of this.counters) {
      if (expiresAt <= now) this.counters.delete(key);
    }
  }
}
