import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { createConnection } from 'mysql2/promise';
import { mysqlConnection } from './mysql.mjs';

// membuat database khusus tes lalu menerapkan migrasi
const name = process.env.DB_TEST_DATABASE || 'lazer_test';
if (!/^[A-Za-z0-9_-]+$/.test(name) || name === process.env.DB_DATABASE) {
  console.error('DB_TEST_DATABASE harus berbeda dari DB_DATABASE.');
  process.exit(1);
}
const client = await createConnection(mysqlConnection());
await client.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4`);
await client.end();

const { status } = spawnSync('node', ['scripts/deploy.mjs'], {
  stdio: 'inherit',
  env: { ...process.env, DB_DATABASE: name },
});
process.exit(status ?? 1);
