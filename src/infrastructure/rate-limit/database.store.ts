import { eq, sql } from 'drizzle-orm';

import { rateLimit } from '~/database/migration/rate_limit.js';
import type { Database } from '~/infrastructure/database/database.types.js';
import { advance, RateLimitRule, RateLimitStore } from './rate-limit.store.js';

export class DatabaseRateLimitStore implements RateLimitStore {
  constructor(private readonly db: Database) {}

  hit(key: string, rule: RateLimitRule) {
    return this.db.transaction(async (tx) => {
      // membuat baris sekaligus menguncinya sampai transaksi selesai
      await tx
        .insert(rateLimit)
        .values({ key, attempts: 0, expiresAt: 0 })
        .onDuplicateKeyUpdate({ set: { key: sql`${rateLimit.key}` } });
      const [row] = await tx
        .select()
        .from(rateLimit)
        .where(eq(rateLimit.key, key))
        .for('update');

      const { next, result } = advance(row, rule, Date.now());
      if (result.allowed) {
        await tx.update(rateLimit).set(next).where(eq(rateLimit.key, key));
      }
      return result;
    });
  }

  async clear(key: string) {
    await this.db.delete(rateLimit).where(eq(rateLimit.key, key));
  }
}
