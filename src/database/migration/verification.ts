import {
  mysqlTable,
  varchar,
  text,
  timestamp,
  index,
} from 'drizzle-orm/mysql-core';

export const verification = mysqlTable(
  'verification',
  {
    id: varchar('id', { length: 36 }).primaryKey().notNull(),
    identifier: varchar('identifier', { length: 191 }).notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expiresAt', {
      mode: 'date',
      fsp: 3,
    }).notNull(),
    createdAt: timestamp('createdAt', {
      mode: 'date',
      fsp: 3,
    }).notNull(),
    updatedAt: timestamp('updatedAt', {
      mode: 'date',
      fsp: 3,
    }).notNull(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
);
