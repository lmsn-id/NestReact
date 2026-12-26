import { text } from './env.js';

/** Kosong = Redis mati total, tidak ada koneksi yang dibuat. */
export function redisConfig(env: NodeJS.ProcessEnv = process.env) {
  return {
    url: text(env, 'REDIS_URL') || null,
    prefix: text(env, 'REDIS_PREFIX', 'app:'),
  };
}
