import {
  mysqlTable,
  varchar,
  text,
  timestamp,
  index,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';

import { user } from './user.js';

export const account = mysqlTable(
  'account',
  {
    id: varchar('id', { length: 36 }).primaryKey().notNull(),
    userId: varchar('userId', { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accountId: varchar('accountId', { length: 255 }).notNull(),
    providerId: varchar('providerId', { length: 64 }).notNull(),
    accessToken: text('accessToken'),
    refreshToken: text('refreshToken'),
    accessTokenExpiresAt: timestamp('accessTokenExpiresAt', {
      mode: 'date',
      fsp: 3,
    }),
    refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt', {
      mode: 'date',
      fsp: 3,
    }),
    scope: text('scope'),
    idToken: text('idToken'),
    password: text('password'),
    createdAt: timestamp('createdAt', {
      mode: 'date',
      fsp: 3,
    }).notNull(),
    updatedAt: timestamp('updatedAt', {
      mode: 'date',
      fsp: 3,
    }).notNull(),
  },
  (table) => [
    index('account_userId_idx').on(table.userId),
    uniqueIndex('account_provider_unique').on(
      table.providerId,
      table.accountId,
    ),
  ],
);
