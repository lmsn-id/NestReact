import {
  type DynamicModule,
  Module,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';

import { SeoController } from '~/support/seo/seo.js';
import { compile } from './compiler.js';
import { Container } from './container.js';
import { routes } from './registry.js';
import { app, setResolver } from './request-context.js';
import { assertReachable } from './uri.js';

/** Memasang semua isi src/routes/web.ts ke NestJS. */
@Module({})
export class RouteModule implements OnApplicationBootstrap {
  constructor(moduleRef: ModuleRef) {
    const container = new Container(moduleRef);
    setResolver((type) => container.resolve(type));
  }

  static register(): DynamicModule {
    assertReachable(routes);
    return {
      module: RouteModule,
      controllers: [SeoController, ...compile(routes)],
    };
  }

  /** Controller yang salah ketahuan saat menyala, bukan saat halamannya dibuka. */
  onApplicationBootstrap() {
    for (const { action } of routes) {
      if (Array.isArray(action)) app(action[0]);
    }
  }
}
