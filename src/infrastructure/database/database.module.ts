import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { sql } from 'drizzle-orm';

import { databaseConfig } from './database.config.js';
import { createDatabase } from './database.factory.js';
import { DATABASE, type Database } from './database.types.js';

async function connect(): Promise<Database> {
  const config = databaseConfig();
  if (config.connection !== 'mysql') {
    throw new Error(
      `DB_CONNECTION=${config.connection}, tetapi tabel di src/database/migration dibuat untuk mysql`,
    );
  }
  const db = await createDatabase(config);
  try {
    await db.execute(sql`select 1`);
  } catch (error) {
    throw new Error(
      `Tidak bisa terhubung ke database "${config.server.database}". Periksa DB_* di .env, lalu jalankan: pnpm db:migrate`,
      { cause: error },
    );
  }
  return db;
}

@Global()
@Module({
  providers: [
    { provide: DATABASE, inject: [ConfigService], useFactory: connect },
  ],
  exports: [DATABASE],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async onApplicationShutdown() {
    const { $client } = this.db as unknown as {
      $client: { end(): Promise<void> };
    };
    await $client.end();
  }
}
