// dibuat otomatis oleh scripts/database.mjs, jangan diedit
import type { MySql2Database } from 'drizzle-orm/mysql2';

export type Database = MySql2Database;
export const DATABASE = Symbol('DATABASE');
