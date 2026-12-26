import type { SecondaryStorage } from 'better-auth';

import type { RedisClient } from '~/infrastructure/redis/redis.module.js';

const INCREMENT = `
local value = redis.call('INCR', KEYS[1])
if value == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return value
`;

/** Penyimpanan Better Auth di atas client Redis milik aplikasi. */
export function redisStorage(redis: RedisClient): SecondaryStorage {
  if (!redis) throw new Error('REDIS_URL belum diisi');
  const name = (key: string) => `auth:${key}`;

  return {
    get: (key) => redis.get(name(key)),
    getAndDelete: (key) => redis.getdel(name(key)),
    increment: async (key, ttl) =>
      Number(await redis.eval(INCREMENT, 1, name(key), ttl)),
    set: async (key, value, ttl) => {
      if (ttl && ttl > 0) await redis.set(name(key), value, 'EX', ttl);
      else await redis.set(name(key), value);
    },
    delete: async (key) => {
      await redis.del(name(key));
    },
  };
}
