import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

// seperti `php artisan key:generate`; --force untuk mengganti kunci lama
if (!existsSync('.env')) copyFileSync('.env.example', '.env');
const env = readFileSync('.env', 'utf8');
const current = /^AUTH_SECRET=(.*)$/m.exec(env)?.[1].replace(/["'\s]/g, '');

if (current && !process.argv.includes('--force')) {
  console.error('AUTH_SECRET sudah ada. Pakai --force untuk mengganti (semua pengguna akan keluar).');
  process.exit(1);
}
const line = `AUTH_SECRET="${randomBytes(32).toString('base64')}"`;
writeFileSync('.env', current === undefined ? `${env.trimEnd()}\n\n${line}\n` : env.replace(/^AUTH_SECRET=.*$/m, () => line));
console.log('AUTH_SECRET dibuat di .env');
