import {
  applyDecorators,
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import { RedirectException, RedirectFilter } from '~/common/http/redirect.js';
import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';

const requestOf = (context: ExecutionContext) =>
  context.switchToHttp().getRequest<Request>();

@Injectable()
export class LoggedInGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    if (requestOf(context).auth) return true;
    throw new RedirectException('/login', 401, 'Silakan masuk dulu', true);
  }
}

@Injectable()
export class GuestGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    if (!requestOf(context).auth) return true;
    throw new RedirectException('/dashboard', 403, 'Anda sudah masuk');
  }
}

@Injectable()
export class VerifiedGuard implements CanActivate {
  constructor(@Inject(AUTH_CONFIG) private readonly config: AuthConfig) {}

  canActivate(context: ExecutionContext) {
    if (!this.config.verifyEmail.enabled) return true;
    if (requestOf(context).auth?.user.emailVerified) return true;
    throw new RedirectException(
      '/verify-email',
      403,
      'Email belum diverifikasi',
    );
  }
}

@Injectable()
export class UnverifiedGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    if (!requestOf(context).auth?.user.emailVerified) return true;
    throw new RedirectException('/dashboard', 403, 'Email sudah terverifikasi');
  }
}

/** Harus login (middleware `auth` di Laravel) */
export const RequireLogin = () =>
  applyDecorators(UseFilters(RedirectFilter), UseGuards(LoggedInGuard));

/** Harus login dan email terverifikasi (`auth` + `verified`) */
export const RequireVerified = () =>
  applyDecorators(
    UseFilters(RedirectFilter),
    UseGuards(LoggedInGuard, VerifiedGuard),
  );

/** Hanya untuk yang belum login (`guest`) */
export const GuestOnly = () =>
  applyDecorators(UseFilters(RedirectFilter), UseGuards(GuestGuard));

/** Halaman verifikasi: yang sudah terverifikasi langsung ke dashboard */
export const UnverifiedOnly = () => UseGuards(UnverifiedGuard);
