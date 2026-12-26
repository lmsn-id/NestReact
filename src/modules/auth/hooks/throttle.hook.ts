import { Inject, Injectable } from '@nestjs/common';
import {
  AfterHook,
  BeforeHook,
  Hook,
  type AuthHookContext,
} from '@thallesp/nestjs-better-auth';
import { APIError, getSessionFromCtx, isAPIError } from 'better-auth/api';
import { createHash } from 'node:crypto';

import { CLIENT_IP_HEADER } from '~/common/http/client-ip.js';
import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import {
  RATE_LIMIT_STORE,
  type RateLimitStore,
} from '~/infrastructure/rate-limit/rate-limit.store.js';

interface Policy {
  rule: 'login' | 'email';
  /** apa yang dibatasi */
  by: 'email+ip' | 'email' | 'ip' | 'user';
  /** hitungan dihapus kalau berhasil */
  clearOnSuccess: boolean;
}

const guessing = { rule: 'login', clearOnSuccess: true } as const;
const sending = { rule: 'email', clearOnSuccess: false } as const;

const POLICIES: Record<string, Policy> = {
  '/sign-in/email': { ...guessing, by: 'email+ip' },
  '/verify-password': { ...guessing, by: 'user' },
  '/change-password': { ...guessing, by: 'user' },
  '/delete-user': { ...guessing, by: 'user' },
  '/sign-up/email': { ...sending, by: 'ip' },
  '/request-password-reset': { ...sending, by: 'email' },
  '/send-verification-email': { ...sending, by: 'email' },
  '/change-email': { ...sending, by: 'user' },
};

/** Berlaku sama untuk form halaman dan panggilan langsung ke /api/auth/*. */
@Hook()
@Injectable()
export class ThrottleHook {
  constructor(
    @Inject(RATE_LIMIT_STORE) private readonly limiter: RateLimitStore,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  @BeforeHook()
  async before(ctx: AuthHookContext) {
    const policy = POLICIES[ctx.path];
    if (!policy) return;

    const { max, lockout } = this.config.rateLimit[policy.rule];
    const { allowed, retryAfter } = await this.limiter.hit(
      await this.key(ctx, policy),
      { max, seconds: lockout, sliding: true },
    );
    if (!allowed) {
      throw new APIError('TOO_MANY_REQUESTS', {
        code: 'TOO_MANY_ATTEMPTS',
        message: `Terlalu banyak percobaan. Coba lagi dalam ${retryAfter} detik.`,
        retryAfter,
      });
    }
  }

  @AfterHook()
  async after(ctx: AuthHookContext) {
    const policy = POLICIES[ctx.path];
    if (!policy?.clearOnSuccess || isAPIError(ctx.context.returned)) return;
    await this.limiter.clear(await this.key(ctx, policy));
  }

  private async key(ctx: AuthHookContext, { by }: Policy) {
    const body = ctx.body as { email?: unknown } | undefined;
    const email =
      typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const ip = ctx.headers?.get(CLIENT_IP_HEADER) ?? '';
    const userId =
      by === 'user' ? ((await getSessionFromCtx(ctx))?.user.id ?? ip) : '';

    const subject = { 'email+ip': `${email}|${ip}`, email, ip, user: userId };
    // di-hash supaya email tidak tersimpan di tabel atau Redis
    return createHash('sha256')
      .update(`${ctx.path}|${subject[by]}`)
      .digest('hex');
  }
}
