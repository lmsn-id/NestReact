import type { AuthSession } from './better-auth.factory.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** diisi SessionMiddleware; null kalau belum login */
      auth: AuthSession | null;
    }
  }
}

export type AuthUser = AuthSession['user'];
