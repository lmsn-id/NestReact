import type { DatabaseConfig } from './database.config.js';
import type { Database } from './database.types.js';

// driver hanya dimuat kalau dipilih di .env
const drivers = {
  sqlite: async ({ file }: DatabaseConfig) =>
    (await import('drizzle-orm/better-sqlite3')).drizzle(file),
  mysql: async ({ server }: DatabaseConfig) =>
    (await import('drizzle-orm/mysql2')).drizzle({ connection: server }),
  pgsql: async ({ server }: DatabaseConfig) =>
    (await import('drizzle-orm/node-postgres')).drizzle({ connection: server }),
};

export async function createDatabase(
  config: DatabaseConfig,
): Promise<Database> {
  return (await drivers[config.connection](config)) as unknown as Database;
}
