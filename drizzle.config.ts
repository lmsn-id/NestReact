import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';
import { databaseConfig } from './src/infrastructure/database/database.config.js';

const { connection, file, server } = databaseConfig();

const common = {
  schema: './src/database/migration/*.ts',
  out: `./drizzle/${connection}`,
};

const configs = {
  sqlite: defineConfig({
    ...common,
    dialect: 'sqlite',
    dbCredentials: { url: file },
  }),
  mysql: defineConfig({ ...common, dialect: 'mysql', dbCredentials: server }),
  pgsql: defineConfig({
    ...common,
    dialect: 'postgresql',
    dbCredentials: { ...server, ssl: false },
  }),
};

export default configs[connection];
