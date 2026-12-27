import { Inject, Injectable } from '@nestjs/common';
import {
  AfterHook,
  BeforeHook,
  Hook,
  type AuthHookContext,
} from '@thallesp/nestjs-better-auth';
import { APIError, getSessionFromCtx, isAPIError } from 'better-auth/api';
import { createHash } from 'node:crypto';

import { __ } from '~/support/route/index.js';
import { CLIENT_IP_HEADER } from '~/common/http/client-ip.js';
import {
  AUTH_CONFIG,
  type AuthConfig,
  MAX_PASSWORD,
} from '~/config/auth.config.js';
import {
  RATE_LIMIT_STORE,
  type RateLimitRule,
  type RateLimitStore,
} from '~/infrastructure/rate-limit/rate-limit.store.js';

type Subject = 'email+ip' | 'email' | 'ip' | 'user';

interface Policy {
  rule: 'login' | 'email';
  /** apa yang dibatasi */
  by: Subject;
  /** batas kedua yang lebih longgar (IP_MAX_ATTEMPTS), lintas akun atau lintas IP */
  wide?: Subject[];
  /** hitungan dihapus kalau berhasil */
  clearOnSuccess: boolean;
}

const guessing = { rule: 'login', clearOnSuccess: true } as const;
const sending = { rule: 'email', clearOnSuccess: false } as const;

const POLICIES: Record<string, Policy> = {
  // tanpa batas per IP, satu IP bisa mencoba ribuan akun
  '/sign-in/email': { ...guessing, by: 'email+ip', wide: ['ip'] },
  '/verify-password': { ...guessing, by: 'user' },
  '/change-password': { ...guessing, by: 'user' },
  '/delete-user': { ...guessing, by: 'user' },
  '/sign-up/email': { ...sending, by: 'ip' },
  // per email+ip, supaya orang lain tidak bisa menghabiskan jatah pemilik email
  '/request-password-reset': {
    ...sending,
    by: 'email+ip',
    wide: ['ip', 'email'],
  },
  '/send-verification-email': {
    ...sending,
    by: 'email+ip',
    wide: ['ip', 'email'],
  },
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
    if (!policy || this.willBeRejected(ctx)) return;

    const { [policy.rule]: narrow, wide } = this.config.rateLimit;
    await this.hit(await this.key(ctx, policy.by), {
      max: narrow.max,
      seconds: narrow.lockout,
      sliding: true,
    });
    for (const by of policy.wide ?? []) {
      await this.hit(await this.key(ctx, by, 'wide'), {
        max: wide.max,
        seconds: wide.window,
        sliding: false,
      });
    }
  }

  /** Password yang panjangnya salah ditolak Better Auth, jadi tidak ikut dihitung. */
  private willBeRejected(ctx: AuthHookContext) {
    if (ctx.path !== '/sign-up/email') return false;
    const { password } = (ctx.body ?? {}) as { password?: unknown };
    return (
      typeof password !== 'string' ||
      password.length < this.config.password.min ||
      password.length > MAX_PASSWORD
    );
  }

  private async hit(key: string, rule: RateLimitRule) {
    const { allowed, retryAfter } = await this.limiter.hit(key, rule);
    if (!allowed) {
      throw new APIError('TOO_MANY_REQUESTS', {
        code: 'TOO_MANY_ATTEMPTS',
        message: __('Terlalu banyak percobaan. Coba lagi dalam {n} detik.', {
          n: retryAfter,
        }),
        retryAfter,
      });
    }
  }

  @AfterHook()
  async after(ctx: AuthHookContext) {
    const policy = POLICIES[ctx.path];
    if (!policy?.clearOnSuccess || isAPIError(ctx.context.returned)) return;
    await this.limiter.clear(await this.key(ctx, policy.by));
  }

  private async key(ctx: AuthHookContext, by: Subject, scope = '') {
    const body = ctx.body as { email?: unknown } | undefined;
    const email =
      typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const ip = ctx.headers?.get(CLIENT_IP_HEADER) ?? '';
    const userId =
      by === 'user' ? ((await getSessionFromCtx(ctx))?.user.id ?? ip) : '';

    const subject = { 'email+ip': `${email}|${ip}`, email, ip, user: userId };
    // di-hash supaya email tidak tersimpan di tabel atau Redis
    return createHash('sha256')
      .update(`${ctx.path}|${scope && `${scope}:${by}|`}${subject[by]}`)
      .digest('hex');
  }
}
