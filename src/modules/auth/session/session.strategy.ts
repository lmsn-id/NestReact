import type { BetterAuthOptions } from 'better-auth';

import type { AuthConfig } from '~/config/auth.config.js';
import type { RedisClient } from '~/infrastructure/redis/redis.module.js';
import { databaseSession } from './database.session.js';
import { jwtSession } from './jwt.session.js';
import { redisSession } from './redis.session.js';

/** Bagian konfigurasi Better Auth yang ditentukan oleh cara menyimpan session. */
export type SessionOptions = Pick<
  BetterAuthOptions,
  'session' | 'secondaryStorage'
>;

export type SessionStrategy = (
  config: AuthConfig,
  redis: RedisClient,
) => SessionOptions;

/** Menambah cara baru = buat satu file lalu daftarkan di sini. */
const strategies: Record<AuthConfig['session']['driver'], SessionStrategy> = {
  database: databaseSession,
  jwt: jwtSession,
  redis: redisSession,
};

export const sessionOptions: SessionStrategy = (config, redis) =>
  strategies[config.session.driver](config, redis);
