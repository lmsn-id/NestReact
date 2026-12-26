import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { InertiaModule } from 'inertia-nestjs';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

import { ShareInertia } from './common/http/share-inertia.middleware.js';
import { DatabaseModule } from './infrastructure/database/database.module.js';
import { MailModule } from './infrastructure/mail/mail.module.js';
import { RedisModule } from './infrastructure/redis/redis.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { SessionMiddleware } from './modules/auth/session.middleware.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { HomeModule } from './modules/home/home.module.js';
import { ProfileModule } from './modules/profile/profile.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

function assetVersion() {
  const hash = createHash('md5');
  for (const file of ['public/build/app.js', 'public/build/app.css']) {
    if (existsSync(file)) hash.update(readFileSync(file));
  }
  return hash.digest('hex');
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'nestjs',
    }),
    DatabaseModule,
    RedisModule,
    MailModule,
    InertiaModule.forRoot({
      rootView: 'app',
      version: assetVersion,
      encryptHistory: true, // isi halaman di riwayat browser tidak terbaca setelah logout
      handleExceptionsUsing: (error) => {
        if ([403, 404, 429, 500, 503].includes(error.statusCode)) {
          return error.render('Error', { status: error.statusCode });
        }
      },
    }),

    AuthModule,
    HomeModule,
    DashboardModule,
    ProfileModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // session dibaca dulu, lalu dibagikan ke halaman
    consumer.apply(SessionMiddleware, ShareInertia).forRoutes('*');
  }
}
