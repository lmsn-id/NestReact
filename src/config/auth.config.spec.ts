import { authConfig } from './auth.config.js';
import { duration } from './env.js';

const AUTH_SECRET = 'x'.repeat(32);

describe('authConfig', () => {
  it('memakai nilai bawaan kalau .env kosong', () => {
    const config = authConfig({ AUTH_SECRET });
    expect(config.session).toEqual({
      driver: 'database',
      ttl: 604800,
      renewAfter: 86400,
    });
    expect(config.rateLimit.wide).toEqual({ max: 20, window: 60 });
  });

  it.each([
    [{ AUTH_SECRET: 'pendek' }, 'AUTH_SECRET'],
    [{ AUTH_SECRET, SESSION_DRIVER: 'redis' }, 'REDIS_URL'],
    [{ AUTH_SECRET, SESSION_TTL: '1h' }, 'SESSION_RENEW_AFTER'],
    [{ AUTH_SECRET, GOOGLE_CLIENT_ID: 'a' }, 'GOOGLE_CLIENT_SECRET'],
    [{ AUTH_SECRET, LOGIN_MAX_ATTEMPTS: '0' }, 'LOGIN_MAX_ATTEMPTS'],
  ])('menolak %o', (env, message) => {
    expect(() => authConfig(env)).toThrow(message);
  });

  it('membaca durasi', () => {
    expect(duration({ A: '15m' }, 'A', '1d')).toBe(900);
    expect(() => duration({ A: '15' }, 'A', '1d')).toThrow('durasi');
  });
});
