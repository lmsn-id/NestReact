import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule as BetterAuthModule } from '@thallesp/nestjs-better-auth';

import {
  AUTH_CONFIG,
  authConfig,
  type AuthConfig,
} from '~/config/auth.config.js';
import {
  DATABASE,
  type Database,
} from '~/infrastructure/database/database.types.js';
import { DatabaseRateLimitStore } from '~/infrastructure/rate-limit/database.store.js';
import { MemoryRateLimitStore } from '~/infrastructure/rate-limit/memory.store.js';
import {
  RATE_LIMIT_STORE,
  type RateLimitStore,
} from '~/infrastructure/rate-limit/rate-limit.store.js';
import { RedisRateLimitStore } from '~/infrastructure/rate-limit/redis.store.js';
import {
  REDIS,
  type RedisClient,
} from '~/infrastructure/redis/redis.module.js';
import { AuthActions } from './auth.actions.js';
import { AuthCleanup } from './auth.cleanup.js';
import { AuthMailer } from './auth.mailer.js';
import { AUTH, type Auth, createAuth } from './better-auth.factory.js';
import { LoginController } from './controllers/login.controller.js';
import { OAuthController } from './controllers/oauth.controller.js';
import { PasswordResetController } from './controllers/password-reset.controller.js';
import { RegisterController } from './controllers/register.controller.js';
import { VerifyEmailController } from './controllers/verify-email.controller.js';
import { JwtSessionHook } from './hooks/jwt-session.hook.js';
import { ThrottleHook } from './hooks/throttle.hook.js';
import { LoginService } from './services/login.service.js';
import { OAuthService } from './services/oauth.service.js';
import { PasswordResetService } from './services/password-reset.service.js';
import { RegisterService } from './services/register.service.js';
import { VerifyEmailService } from './services/verify-email.service.js';

/** Bagian yang dibutuhkan Better Auth sebelum rutenya dipasang. */
@Global()
@Module({
  providers: [
    {
      provide: AUTH_CONFIG,
      inject: [ConfigService], // menunggu .env selesai dibaca
      useFactory: () => authConfig(),
    },
    {
      provide: RATE_LIMIT_STORE,
      inject: [AUTH_CONFIG, DATABASE, REDIS],
      useFactory: (
        config: AuthConfig,
        db: Database,
        redis: RedisClient,
      ): RateLimitStore => {
        if (config.rateLimit.store === 'redis' && redis) {
          return new RedisRateLimitStore(redis);
        }
        return config.rateLimit.store === 'memory'
          ? new MemoryRateLimitStore()
          : new DatabaseRateLimitStore(db);
      },
    },
    AuthMailer,
    {
      provide: AUTH,
      inject: [AUTH_CONFIG, DATABASE, REDIS, RATE_LIMIT_STORE, AuthMailer],
      useFactory: (
        config: AuthConfig,
        db: Database,
        redis: RedisClient,
        limiter: RateLimitStore,
        mailer: AuthMailer,
      ) => createAuth({ config, db, redis, limiter, mailer }),
    },
  ],
  exports: [AUTH, AUTH_CONFIG, RATE_LIMIT_STORE, AuthMailer],
})
class AuthCoreModule {}

@Global()
@Module({
  imports: [
    AuthCoreModule,
    BetterAuthModule.forRootAsync({
      inject: [AUTH],
      useFactory: (auth: Auth) => ({ auth }),
      disableGlobalAuthGuard: true, // diganti guard di auth.guards.ts
    }),
  ],
  controllers: [
    LoginController,
    OAuthController,
    RegisterController,
    PasswordResetController,
    VerifyEmailController,
  ],
  providers: [
    AuthActions,
    AuthCleanup,
    ThrottleHook,
    JwtSessionHook,
    LoginService,
    OAuthService,
    RegisterService,
    PasswordResetService,
    VerifyEmailService,
  ],
  exports: [AuthActions, OAuthService],
})
export class AuthModule {}
