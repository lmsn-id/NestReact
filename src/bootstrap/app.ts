import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import hbs from 'hbs';
import { InertiaValidationPipe } from 'inertia-nestjs';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { AppModule, ObserveInstrument } from '~/app.module.js';
import { clientIp } from '~/common/http/client-ip.js';
import { sameOrigin } from '~/common/http/same-origin.js';
import { securityHeaders } from '~/common/http/security-headers.js';
import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { int } from '~/config/env.js';
import { requestContext } from '~/support/route/index.js';

/** Aplikasi yang sudah lengkap tetapi belum menerima permintaan; dipakai juga oleh tes. */
export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
    bodyParser: false, // dipasang oleh modul Better Auth
  });
  const { appUrl } = app.get<AuthConfig>(AUTH_CONFIG);

  // jumlah proxy di depan aplikasi (nginx, Cloudflare); 0 = langsung
  app.set('trust proxy', int(process.env, 'TRUST_PROXY', 0, 0));
  app.disable('x-powered-by');
  app.use(
    requestContext,
    clientIp,
    securityHeaders(appUrl, process.env.VITE_DEV_SERVER),
    sameOrigin(appUrl),
  );
  app.enableShutdownHooks();

  app.setLocal('viteDev', process.env.VITE_DEV_SERVER);
  app.setLocal('appName', process.env.APP_NAME ?? 'App');
  app.setLocal('appUrl', appUrl);
  app.useStaticAssets(join(process.cwd(), 'public'));
  app.setBaseViewsDir(join(process.cwd(), 'resources/views'));
  app.setViewEngine('hbs');
  hbs.registerHelper('json', (value: unknown) =>
    JSON.stringify(value).replace(/</g, '\\u003c'),
  );
  hbs.registerHelper('asset', (path: string) => {
    const file = join(process.cwd(), 'public', path);
    return existsSync(file)
      ? `${path}?v=${Math.floor(statSync(file).mtimeMs)}`
      : path;
  });

  app.useGlobalPipes(new InertiaValidationPipe({ whitelist: true }));

  return app;
}
