import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  Inject,
  Injectable,
  type Type,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import {
  RATE_LIMIT_STORE,
  type RateLimitStore,
} from '~/infrastructure/rate-limit/rate-limit.store.js';

/** middleware('throttle:60,1') = 60 permintaan per 1 menit, per user atau per IP */
export function throttle(spec: string): Type<CanActivate> {
  const [max, minutes = 1] = spec.split(',').map(Number);
  if (!Number.isInteger(max) || max < 1 || !(minutes > 0)) {
    throw new Error(`throttle:${spec} salah, contoh yang benar: throttle:60,1`);
  }

  @Injectable()
  class ThrottleGuard implements CanActivate {
    constructor(
      @Inject(RATE_LIMIT_STORE) private readonly limiter: RateLimitStore,
    ) {}

    async canActivate(context: ExecutionContext) {
      const http = context.switchToHttp();
      const req = http.getRequest<Request>();
      const who = req.auth?.user.id ?? req.ip ?? '';
      const { allowed, retryAfter } = await this.limiter.hit(
        `route:${spec}:${who}`,
        { max, seconds: Math.ceil(minutes * 60), sliding: false },
      );
      if (allowed) return true;
      http.getResponse<Response>().setHeader('Retry-After', retryAfter);
      throw new HttpException('Terlalu banyak percobaan.', 429);
    }
  }
  return ThrottleGuard;
}
