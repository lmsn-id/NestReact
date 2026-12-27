import { bool, duration, int, oneOf, text } from './env.js';

export const AUTH_CONFIG = Symbol('AUTH_CONFIG');
export const MAX_PASSWORD = 128;

/** Dua-duanya kosong = provider mati dan tombolnya tidak muncul. */
function oauthProvider(env: NodeJS.ProcessEnv, name: string) {
  const clientId = text(env, `${name}_CLIENT_ID`);
  const clientSecret = text(env, `${name}_CLIENT_SECRET`);
  if (!clientId && !clientSecret) return null;
  if (!clientId || !clientSecret) {
    throw new Error(
      `${name}_CLIENT_ID dan ${name}_CLIENT_SECRET harus diisi dua-duanya`,
    );
  }
  return { clientId, clientSecret };
}

/** Semua perilaku auth dibaca dari .env di sini, tidak di tempat lain. */
export function authConfig(env: NodeJS.ProcessEnv = process.env) {
  const secret = text(env, 'AUTH_SECRET');
  if (secret.length < 32) {
    throw new Error(
      'AUTH_SECRET belum diisi atau kurang dari 32 karakter. Jalankan: pnpm key:generate',
    );
  }

  const driver = oneOf(
    env,
    'SESSION_DRIVER',
    ['database', 'jwt', 'redis'],
    'database',
  );
  const rateLimitStore = oneOf(
    env,
    'RATE_LIMIT_STORE',
    ['database', 'redis', 'memory'],
    'database',
  );

  const needsRedis = driver === 'redis' || rateLimitStore === 'redis';
  if (needsRedis && !text(env, 'REDIS_URL')) {
    throw new Error(
      'SESSION_DRIVER atau RATE_LIMIT_STORE memakai redis, tetapi REDIS_URL kosong',
    );
  }

  const session = {
    driver,
    ttl: duration(env, 'SESSION_TTL', '7d'),
    /** session yang masih dipakai diperpanjang setelah umur ini */
    renewAfter: duration(env, 'SESSION_RENEW_AFTER', '1d'),
  };
  if (session.renewAfter >= session.ttl) {
    throw new Error('SESSION_RENEW_AFTER harus lebih pendek dari SESSION_TTL');
  }

  return {
    appName: text(env, 'APP_NAME', 'App'),
    appUrl: new URL(text(env, 'APP_URL', 'http://localhost:3000')).origin,
    secret,
    session,
    jwt: {
      /** sama dengan session.maxAge di Auth.js */
      maxAge: duration(env, 'JWT_MAX_AGE', '30d'),
    },
    oauth: {
      google: oauthProvider(env, 'GOOGLE'),
      github: oauthProvider(env, 'GITHUB'),
    },
    password: {
      min: int(env, 'PASSWORD_MIN_LENGTH', 8, 8),
      resetTtl: duration(env, 'PASSWORD_RESET_TTL', '1h'),
    },
    verifyEmail: {
      enabled: bool(env, 'EMAIL_VERIFICATION', true),
      ttl: duration(env, 'EMAIL_VERIFICATION_TTL', '1h'),
    },
    rateLimit: {
      store: rateLimitStore,
      login: {
        max: int(env, 'LOGIN_MAX_ATTEMPTS', 3),
        lockout: duration(env, 'LOGIN_LOCKOUT', '1m'),
      },
      email: {
        max: int(env, 'EMAIL_MAX_ATTEMPTS', 3),
        lockout: duration(env, 'EMAIL_LOCKOUT', '1m'),
      },
      /** batas lebar per IP dan per email, lintas akun */
      wide: {
        max: int(env, 'IP_MAX_ATTEMPTS', 20),
        window: duration(env, 'IP_WINDOW', '1m'),
      },
      api: {
        max: int(env, 'API_RATE_LIMIT_MAX', 60),
        window: duration(env, 'API_RATE_LIMIT_WINDOW', '1m'),
      },
    },
  };
}

export type AuthConfig = ReturnType<typeof authConfig>;
