import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { Logger } from '@nestjs/common';
import { betterAuth } from 'better-auth';

import { CLIENT_IP_HEADER } from '~/common/http/client-ip.js';
import { type AuthConfig, MAX_PASSWORD } from '~/config/auth.config.js';
import { account } from '~/database/migration/account.js';
import { session } from '~/database/migration/session.js';
import { user } from '~/database/migration/user.js';
import { verification } from '~/database/migration/verification.js';
import type { Database } from '~/infrastructure/database/database.types.js';
import type { RateLimitStore } from '~/infrastructure/rate-limit/rate-limit.store.js';
import type { RedisClient } from '~/infrastructure/redis/redis.module.js';
import type { AuthMailer } from './auth.mailer.js';
import { sessionOptions } from './session/session.strategy.js';

export const AUTH = Symbol('AUTH');

interface Dependencies {
  config: AuthConfig;
  db: Database;
  redis: RedisClient;
  limiter: RateLimitStore;
  mailer: AuthMailer;
}

export function createAuth({
  config,
  db,
  redis,
  limiter,
  mailer,
}: Dependencies) {
  const logger = new Logger('BetterAuth');

  return betterAuth({
    ...sessionOptions(config, redis),
    appName: config.appName,
    baseURL: config.appUrl,
    basePath: '/api/auth',
    secret: config.secret,
    trustedOrigins: [config.appUrl],
    telemetry: { enabled: false },
    logger: {
      // gagal login adalah hal biasa, bukan peringatan server
      level: 'error',
      log: (_level, message) => logger.error(message),
    },

    database: drizzleAdapter(db, {
      provider: 'mysql',
      schema: { user, session, account, verification },
      transaction: true,
    }),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: config.password.min,
      maxPasswordLength: MAX_PASSWORD,
      resetPasswordTokenExpiresIn: config.password.resetTtl,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, token }) => mailer.resetPassword(user, token),
    },
    socialProviders: {
      ...(config.oauth.google && {
        google: { ...config.oauth.google, prompt: 'select_account' as const },
      }),
      ...(config.oauth.github && { github: config.oauth.github }),
    },
    account: { encryptOAuthTokens: true },
    onAPIError: { errorURL: `${config.appUrl}/login` },
    emailVerification: {
      sendOnSignUp: config.verifyEmail.enabled,
      expiresIn: config.verifyEmail.ttl,
      sendVerificationEmail: ({ user, url }) => mailer.verifyEmail(user, url),
    },
    user: {
      changeEmail: { enabled: true, updateEmailWithoutVerification: true },
      deleteUser: { enabled: true },
    },
    // token reset hanya disimpan sebagai hash
    verification: { storeIdentifier: 'hashed', storeInDatabase: true },

    // batas umum untuk /api/auth/*; batas login ada di hooks/throttle.hook.ts
    rateLimit: {
      enabled: true,
      customRules: {
        '/**': () => ({
          window: config.rateLimit.api.window,
          max: config.rateLimit.api.max,
        }),
      },
      customStorage: {
        consume: async (key, { window, max }) => {
          const { allowed, retryAfter } = await limiter.hit(`api:${key}`, {
            max,
            seconds: window,
            sliding: false,
          });
          return { allowed, retryAfter: allowed ? null : retryAfter };
        },
      },
    },

    hooks: {}, // diisi oleh class ber-@Hook()
    advanced: {
      cookiePrefix: 'app',
      database: { generateId: 'uuid' },
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
      // kirim email di latar supaya lama respons tidak membocorkan email terdaftar
      backgroundTasks: {
        handler: (task) => {
          void task.catch((error: unknown) => logger.error(error));
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
export type AuthSession = Auth['$Infer']['Session'];
