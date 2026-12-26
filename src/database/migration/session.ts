import {
  mysqlTable,
  varchar,
  text,
  timestamp,
  index,
} from 'drizzle-orm/mysql-core';

import { user } from './user.js';

export const session = mysqlTable(
  'session',
  {
    id: varchar('id', { length: 36 }).primaryKey().notNull(),
    userId: varchar('userId', { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    token: varchar('token', { length: 255 }).notNull().unique(),
    expiresAt: timestamp('expiresAt', { fsp: 3 }).notNull(),
    ipAddress: text('ipAddress'),
    userAgent: text('userAgent'),
    createdAt: timestamp('createdAt', { fsp: 3 }).notNull(),
    updatedAt: timestamp('updatedAt', { fsp: 3 }).notNull(),
  },
  (table) => [index('session_userId_idx').on(table.userId)],
);
