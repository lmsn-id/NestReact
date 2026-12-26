import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationShutdown,
  type OnModuleInit,
} from '@nestjs/common';
import { lt } from 'drizzle-orm';

import { rateLimit } from '~/database/migration/rate_limit.js';
import { session } from '~/database/migration/session.js';
import { verification } from '~/database/migration/verification.js';
import {
  DATABASE,
  type Database,
} from '~/infrastructure/database/database.types.js';

/** Membuang baris kedaluwarsa setiap jam supaya tabel tidak terus membesar. */
@Injectable()
export class AuthCleanup implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(AuthCleanup.name);
  private timer?: NodeJS.Timeout;

  constructor(@Inject(DATABASE) private readonly db: Database) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      void this.run().catch((error: unknown) => this.logger.error(error));
    }, 3_600_000).unref();
  }

  onApplicationShutdown() {
    clearInterval(this.timer);
  }

  async run() {
    const now = new Date();
    await this.db.delete(session).where(lt(session.expiresAt, now));
    await this.db.delete(verification).where(lt(verification.expiresAt, now));
    await this.db
      .delete(rateLimit)
      .where(lt(rateLimit.expiresAt, now.getTime()));
  }
}
