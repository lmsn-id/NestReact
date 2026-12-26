import {
  bigint,
  index,
  int,
  mysqlTable,
  varchar,
} from 'drizzle-orm/mysql-core';

export const rateLimit = mysqlTable(
  'rate_limit',
  {
    key: varchar('key', { length: 191 }).primaryKey().notNull(),
    attempts: int('attempts').notNull(),
    expiresAt: bigint('expiresAt', { mode: 'number' }).notNull(), // epoch ms
  },
  (table) => [index('rate_limit_expiresAt_idx').on(table.expiresAt)],
);
