import {
  type CanActivate,
  Controller,
  HttpCode,
  Inject,
  NotFoundException,
  RequestMapping,
  RequestMethod,
  type Type,
} from '@nestjs/common';
import {
  InertiaHandleException,
  InertiaResponseHandledException,
  InertiaService,
} from 'inertia-nestjs';

import { middlewareAliases } from '~/bootstrap/middleware.js';
import { RedirectFilter } from '~/common/http/redirect.js';
import { app, currentHttp } from './request-context.js';
import { Responsable } from './responses.js';
import type { Closure, Middleware, RouteDefinition, Verb } from './route.js';
import { throttle } from './throttle.guard.js';
import { expressPath, paramNames } from './uri.js';

// NestJS 12 tidak lagi mengekspor nama-nama ini; nilainya tetap sejak versi 6
const GUARDS = '__guards__';
const FILTERS = '__exceptionFilters__';
const ARGUMENTS = '__routeArguments__';
const REDIRECT = '__redirect__';
const PARAM_TYPES = 'design:paramtypes';
const INERTIA_PAGE = 'inertia:component';
/** milik class controller asli, tidak boleh ikut disalin */
const OWN =
  /^(path|host|scope:options|design:|self:|__(controller|injectable)__|__routeArguments__)/;

function guardOf(middleware: Middleware): Type<CanActivate> {
  if (typeof middleware !== 'string') return middleware;
  if (middleware.startsWith('throttle:')) return throttle(middleware.slice(9));
  const guard = (middlewareAliases as Record<string, Type<CanActivate>>)[
    middleware
  ];
  if (!guard) {
    throw new Error(
      `Middleware [${middleware}] belum didaftarkan di src/bootstrap/middleware.ts`,
    );
  }
  return guard;
}

/** Nilai parameter sesuai urutan di alamat; yang melanggar where() dijawab 404. */
function readParams({ uri, wheres }: RouteDefinition) {
  const { params } = currentHttp().req;
  return paramNames(uri).map((name) => {
    const raw = params[name] as string | string[] | undefined;
    const value = Array.isArray(raw) ? raw.join('/') : raw;
    const pattern = wheres[name];
    if (
      value !== undefined &&
      pattern &&
      !new RegExp(`^(?:${pattern})$`).test(value)
    ) {
      throw new NotFoundException();
    }
    return value as string;
  });
}

function copyMetadata(from: object, to: object, skip?: RegExp) {
  for (const key of Reflect.getMetadataKeys(from) as string[]) {
    if (typeof key === 'string' && skip?.test(key)) continue;
    const own = Reflect.getMetadata(key, from) as unknown;
    const existing = Reflect.getMetadata(key, to) as unknown;
    // guard di class dan di method berlaku dua-duanya
    const value =
      Array.isArray(own) && Array.isArray(existing)
        ? [...(existing as unknown[]), ...(own as unknown[])]
        : own;
    Reflect.defineMetadata(key, value, to);
  }
}

/** Satu route menjadi satu controller NestJS, supaya urutan penulisan terjaga. */
function controllerFor(route: RouteDefinition, verb: Verb | 'ANY') {
  const { action } = route;
  const [target, method] = Array.isArray(action) ? action : [];
  const original =
    target && method
      ? (target.prototype as Record<string, Closure>)[method]
      : undefined;
  // method tanpa @Body(), @Param(), dan sejenisnya menerima parameter berurutan
  const args = (target &&
    Reflect.getMetadata(ARGUMENTS, target, method!)) as unknown;
  const answersItself =
    !!original &&
    (Reflect.hasMetadata(REDIRECT, original) ||
      Reflect.hasMetadata(INERTIA_PAGE, original));

  @Controller()
  class RouteController {
    constructor(
      @Inject(InertiaService) private readonly inertia: InertiaService,
    ) {}

    async handle(...injected: unknown[]) {
      const params = readParams(route);
      const result = original
        ? await (original as (...all: unknown[]) => unknown).apply(
            app(target!),
            args ? injected : params,
          )
        : await (action as Closure)(...params);

      if (answersItself) return result;
      const http = currentHttp();
      if (result instanceof Responsable) {
        await result.send(http, this.inertia);
      } else if (verb === 'GET' || result === undefined) {
        return result; // teks, JSON, atau berkas dikirim oleh NestJS
      } else if (typeof result === 'string') {
        http.res.send(result);
      } else {
        http.res.json(result);
      }
      throw new InertiaResponseHandledException(); // jawaban sudah terkirim
    }
  }

  const prototype = RouteController.prototype as object;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'handle')!;
  const handle = descriptor.value as Closure;
  HttpCode(200)(prototype, 'handle', descriptor);
  if (verb !== 'GET') {
    // kesalahan isian form kembali ke halaman sebelumnya, di bawah inputnya
    InertiaHandleException({ codes: [400, 422] })(
      prototype,
      'handle',
      descriptor,
    );
  }
  Reflect.defineMetadata(GUARDS, route.middlewares.map(guardOf), handle);
  Reflect.defineMetadata(FILTERS, [RedirectFilter], handle);
  if (target && original) {
    copyMetadata(target, handle, OWN);
    copyMetadata(original, handle, OWN);
    if (args) {
      Reflect.defineMetadata(ARGUMENTS, args, RouteController, 'handle');
      Reflect.defineMetadata(
        PARAM_TYPES,
        Reflect.getMetadata(PARAM_TYPES, target.prototype as object, method!),
        prototype,
        'handle',
      );
    }
  }
  RequestMapping({
    path: expressPath(route),
    method: verb === 'ANY' ? RequestMethod.ALL : RequestMethod[verb],
  })(prototype, 'handle', descriptor);

  Object.defineProperty(RouteController, 'name', {
    value: `Route ${verb} ${route.uri}`,
  });
  return RouteController;
}

/** Fallback selalu paling akhir, di mana pun ditulisnya. */
export function compile(routes: RouteDefinition[]): Type<object>[] {
  return [...routes]
    .sort((a, b) => Number(a.isFallback) - Number(b.isFallback))
    .flatMap((route) =>
      route.verbs === 'ANY'
        ? [controllerFor(route, 'ANY')]
        : route.verbs.map((verb) => controllerFor(route, verb)),
    );
}
