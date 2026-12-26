import type { SecondaryStorage } from 'better-auth';

import { JwtCodec } from './jwt.codec.js';
import type { SessionStrategy } from './session.strategy.js';

/**
 * Gaya Auth.js v5: satu token terenkripsi di cookie, tanpa refresh token.
 * Session tidak pernah disimpan atau dibaca dari database.
 *
 * Better Auth meminta session lewat "storage"; di sini isinya dibuka langsung
 * dari token. Token baru dibuat oleh hooks/jwt-session.hook.ts.
 */
export const jwtSession: SessionStrategy = ({ secret, jwt }) => ({
  secondaryStorage: tokenStorage(new JwtCodec(secret, jwt.maxAge)),
  session: {
    expiresIn: jwt.maxAge,
    disableSessionRefresh: true, // diperpanjang dengan menandatangani ulang token
    storeSessionInDatabase: false,
    cookieCache: { enabled: false },
  },
});

function tokenStorage(codec: JwtCodec): SecondaryStorage {
  const nothing = () => null;
  return {
    get: async (key) => {
      // daftar perangkat memang selalu kosong di mode ini
      if (key.startsWith('active-sessions-')) return '[]';
      const isToken = key.split('.').length === 5; // bentuk JWE
      const session = isToken ? await codec.decode(key) : null;
      return session && JSON.stringify(session);
    },
    set: nothing,
    delete: nothing,
    getAndDelete: nothing,
    increment: () => {
      throw new Error('Mode jwt tidak menyimpan hitungan');
    },
  };
}
