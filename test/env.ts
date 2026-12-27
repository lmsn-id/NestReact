import 'dotenv/config';

// Database terpisah, supaya tes tidak pernah menyentuh data asli.
// Buat dan isi tabelnya dengan: pnpm test:e2e:setup
Object.assign(process.env, {
  DB_DATABASE: process.env.DB_TEST_DATABASE || 'lazer_test',
  APP_URL: 'http://localhost:3000',
  AUTH_SECRET: 'hanya-untuk-tes-hanya-untuk-tes-hanya-untuk-tes',
  APP_LOCALES: 'id,en',
  APP_LOCALE: 'id',
  SESSION_DRIVER: 'database',
  RATE_LIMIT_STORE: 'memory',
  LOGIN_MAX_ATTEMPTS: '3',
  EMAIL_MAX_ATTEMPTS: '3',
  IP_MAX_ATTEMPTS: '20',
  IP_WINDOW: '1m',
  EMAIL_VERIFICATION: 'true',
  PASSWORD_MIN_LENGTH: '8',
  MAIL_DRIVER: 'log',
  TRUST_PROXY: '1', // supaya tiap tes bisa memakai IP sendiri
  OBSERVE_APP_KEY: '',
  OBSERVE_APP_SECRET: '',
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',
  GITHUB_CLIENT_ID: '',
  GITHUB_CLIENT_SECRET: '',
});
delete process.env.VITE_DEV_SERVER;
