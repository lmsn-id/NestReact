import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';
import { databaseConfig } from './src/infrastructure/database/database.config.js';

export default defineConfig({
  dialect: 'mysql',
  schema: './src/database/migration/*.ts',
  out: './drizzle/mysql',
  dbCredentials: databaseConfig(),
});
