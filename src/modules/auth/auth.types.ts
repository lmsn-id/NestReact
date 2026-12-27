import type { AuthSession } from './better-auth.factory.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** diisi SessionMiddleware; null kalau belum login */
      auth: AuthSession | null;
      /** diisi localeMiddleware, misalnya 'id' */
      locale: string;
    }
  }
}

export type AuthUser = AuthSession['user'];
