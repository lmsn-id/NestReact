import type { SessionStrategy } from './session.strategy.js';

/**
 * Gaya Laravel: session disimpan di tabel `session`, dibaca setiap permintaan.
 * Logout atau pencabutan langsung berlaku.
 */
export const databaseSession: SessionStrategy = ({ session }) => ({
  session: {
    expiresIn: session.ttl,
    updateAge: session.renewAfter,
    cookieCache: { enabled: false },
  },
});
