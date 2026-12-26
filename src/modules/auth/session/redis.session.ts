import { redisStorage } from './redis.storage.js';
import type { SessionStrategy } from './session.strategy.js';

/** Sama seperti `database`, tetapi session disimpan di Redis. */
export const redisSession: SessionStrategy = ({ session }, redis) => ({
  secondaryStorage: redisStorage(redis),
  session: {
    expiresIn: session.ttl,
    updateAge: session.renewAfter,
    cookieCache: { enabled: false },
    storeSessionInDatabase: false,
  },
});
