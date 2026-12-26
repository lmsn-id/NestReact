import type { Redis } from 'ioredis';

import { RateLimitRule, RateLimitStore } from './rate-limit.store.js';

// satu skrip Lua = satu langkah atomik di Redis
const HIT = `
local attempts = tonumber(redis.call('GET', KEYS[1]) or '0')
if attempts >= tonumber(ARGV[1]) then
  return redis.call('PTTL', KEYS[1])
end
redis.call('INCR', KEYS[1])
if attempts == 0 or ARGV[3] == '1' then
  redis.call('PEXPIRE', KEYS[1], ARGV[2])
end
return -1
`;

export class RedisRateLimitStore implements RateLimitStore {
  constructor(private readonly redis: Redis) {}

  async hit(key: string, rule: RateLimitRule) {
    const wait = Number(
      await this.redis.eval(
        HIT,
        1,
        `limit:${key}`,
        rule.max,
        rule.seconds * 1000,
        rule.sliding ? '1' : '0',
      ),
    );
    return wait < 0
      ? { allowed: true, retryAfter: 0 }
      : { allowed: false, retryAfter: Math.max(1, Math.ceil(wait / 1000)) };
  }

  async clear(key: string) {
    await this.redis.del(`limit:${key}`);
  }
}
