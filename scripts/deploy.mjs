import 'dotenv/config';
import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { mysqlConnection } from './mysql.mjs';

// menerapkan migrasi yang sudah ada di folder drizzle/ tanpa bertanya;
// jalan di server produksi karena tidak membutuhkan drizzle-kit
if (process.env.DB_CONNECTION !== 'mysql') {
  console.error('DB_CONNECTION di .env harus mysql.');
  process.exit(1);
}

const db = drizzle({
  connection: { ...mysqlConnection(), database: process.env.DB_DATABASE },
});

try {
  await migrate(db, { migrationsFolder: 'drizzle/mysql' });
  console.log('Migrasi selesai.');
} catch (error) {
  console.error('Migrasi gagal:', error.cause?.message ?? error.message);
  process.exitCode = 1;
} finally {
  await db.$client.end();
}
