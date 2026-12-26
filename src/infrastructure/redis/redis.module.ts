import {
  Global,
  Inject,
  Logger,
  Module,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

import { redisConfig } from '~/config/redis.config.js';

/** Berisi client Redis, atau null kalau REDIS_URL kosong. */
export const REDIS = Symbol('REDIS');
export type RedisClient = Redis | null;

async function connect(): Promise<RedisClient> {
  const { url, prefix } = redisConfig();
  if (!url) return null;

  const client = new Redis(url, {
    keyPrefix: prefix,
    lazyConnect: true,
    maxRetriesPerRequest: 2,
  });
  const logger = new Logger('Redis');
  client.on('error', (error: Error) => logger.error(error.message));
  try {
    await client.connect();
    await client.ping();
  } catch (error) {
    client.disconnect();
    throw new Error('Tidak bisa terhubung ke REDIS_URL', { cause: error });
  }
  return client;
}

@Global()
@Module({
  providers: [{ provide: REDIS, inject: [ConfigService], useFactory: connect }],
  exports: [REDIS],
})
export class RedisModule implements OnApplicationShutdown {
  constructor(@Inject(REDIS) private readonly redis: RedisClient) {}

  async onApplicationShutdown() {
    await this.redis?.quit();
  }
}
