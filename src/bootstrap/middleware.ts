import type { CanActivate, Type } from '@nestjs/common';

import {
  GuestGuard,
  LoggedInGuard,
  VerifiedGuard,
} from '~/modules/auth/auth.guards.js';

/**
 * Nama pendek untuk Route.middleware('...'), seperti alias di bootstrap/app.php.
 * `throttle:60,1` (60 permintaan per 1 menit) sudah tersedia tanpa didaftarkan.
 */
export const middlewareAliases = {
  auth: LoggedInGuard,
  verified: VerifiedGuard,
  guest: GuestGuard,
} satisfies Record<string, Type<CanActivate>>;
