import type { CanActivate, Type } from '@nestjs/common';

import type { middlewareAliases } from '~/bootstrap/middleware.js';
import { routes } from './registry.js';
import { redirect, view } from './responses.js';

export type Verb = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS';
type VerbInput = Verb | Lowercase<Verb>;

export type Middleware =
  | keyof typeof middlewareAliases
  | `throttle:${number}`
  | `throttle:${number},${number}`
  | Type<CanActivate>;

/** Parameter route masuk berurutan: '/user/{id}' -> (id) => ... */
export type Closure = (...params: string[]) => unknown;

type MethodOf<C> = {
  [K in keyof C]: C[K] extends (...args: never[]) => unknown ? K : never;
}[keyof C] &
  string;

export type ControllerAction = [controller: Type<object>, method: string];
type Handler = Closure | ControllerAction;

interface Attributes {
  prefix: string;
  name: string;
  middleware: Middleware[];
  where: Record<string, string>;
  controller?: Type<object>;
}

const EMPTY: Attributes = { prefix: '', name: '', middleware: [], where: {} };

/** Grup yang sedang dibuka; Route.get() di dalamnya mewarisi isinya. */
let current: Attributes = EMPTY;

const list = <T>(value: T | T[]) => (Array.isArray(value) ? value : [value]);
const join = (...parts: string[]) =>
  `/${parts
    .map((part) => part.replace(/^\/+|\/+$/g, ''))
    .filter(Boolean)
    .join('/')}`;

function merge(outer: Attributes, inner: Attributes): Attributes {
  return {
    prefix: join(outer.prefix, inner.prefix),
    name: outer.name + inner.name,
    middleware: [...outer.middleware, ...inner.middleware],
    where: { ...outer.where, ...inner.where },
    controller: inner.controller ?? outer.controller,
  };
}

/** Yang bisa disambung di belakang satu route: .name() .middleware() .where() */
export class RouteDefinition {
  readonly uri: string;
  nameValue?: string;
  readonly middlewares: Middleware[];
  readonly wheres: Record<string, string>;
  isFallback = false;
  private readonly namePrefix: string;

  constructor(
    readonly verbs: Verb[] | 'ANY',
    uri: string,
    readonly action: Handler,
  ) {
    this.uri = join(current.prefix, uri);
    this.namePrefix = current.name;
    this.middlewares = [...current.middleware];
    this.wheres = { ...current.where };
  }

  name(name: string) {
    const full = this.namePrefix + name;
    if (routes.some((item) => item !== this && item.nameValue === full)) {
      throw new Error(`Nama route [${full}] dipakai dua kali`);
    }
    this.nameValue = full;
    return this;
  }

  middleware(middleware: Middleware | Middleware[]) {
    this.middlewares.push(...list(middleware));
    return this;
  }

  where(name: string | Record<string, string>, pattern?: string) {
    Object.assign(
      this.wheres,
      typeof name === 'string' ? { [name]: pattern ?? '.+' } : name,
    );
    return this;
  }

  whereNumber = (name: string) => this.where(name, '[0-9]+');
  whereAlpha = (name: string) => this.where(name, '[a-zA-Z]+');
  whereAlphaNumeric = (name: string) => this.where(name, '[a-zA-Z0-9]+');
  whereUuid = (name: string) =>
    this.where(name, '[\\da-fA-F]{8}(?:-[\\da-fA-F]{4}){3}-[\\da-fA-F]{12}');
  whereIn = (name: string, values: (string | number)[]) =>
    this.where(
      name,
      values
        .map((value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('|'),
    );
}

/** Route.middleware('auth').prefix('admin').name('admin.').group(() => { ... }) */
export class RouteRegistrar {
  constructor(private readonly attributes: Attributes = EMPTY) {}

  private extend(extra: Partial<Attributes>) {
    return new RouteRegistrar(
      merge(this.attributes, { ...EMPTY, ...extra } as Attributes),
    );
  }

  middleware = (middleware: Middleware | Middleware[]) =>
    this.extend({ middleware: list(middleware) });
  prefix = (prefix: string) => this.extend({ prefix });
  name = (name: string) => this.extend({ name });
  where = (where: Record<string, string>) => this.extend({ where });

  /** Di dalam grup cukup tulis nama method: Route.get('/orders', 'index') */
  controller = (controller: Type<object>) => this.extend({ controller });

  group(callback: () => void) {
    const outer = current;
    current = merge(outer, this.attributes);
    try {
      callback();
    } finally {
      current = outer; // tetap pulih walau isi grup salah tulis
    }
  }
}

function resolveAction(action: unknown): Handler {
  if (typeof action === 'string') {
    if (!current.controller) {
      throw new Error(
        `Route ke method "${action}" harus di dalam Route.controller(...).group()`,
      );
    }
    return resolveAction([current.controller, action]);
  }
  if (Array.isArray(action)) {
    const [controller, method] = action as ControllerAction;
    const target = controller.prototype as Record<string, unknown>;
    if (typeof target[method] !== 'function') {
      throw new Error(`Method ${controller.name}::${method} does not exist.`);
    }
    return [controller, method];
  }
  // class dengan method __invoke, seperti controller satu aksi di Laravel
  const prototype = (action as { prototype?: object }).prototype;
  if (prototype && '__invoke' in prototype) {
    return [action as Type<object>, '__invoke'];
  }
  return action as Closure;
}

function add(verbs: Verb[] | 'ANY', uri: string, action: unknown) {
  const definition = new RouteDefinition(verbs, uri, resolveAction(action));
  routes.push(definition);
  return definition;
}

type Invokable = Type<{ __invoke(...args: never[]): unknown }>;

/** Bentuk pemanggilan yang sama untuk get, post, put, patch, delete, options, any. */
interface Register {
  <C extends object>(
    uri: string,
    action: readonly [Type<C>, MethodOf<C>],
  ): RouteDefinition;
  (uri: string, action: Closure | Invokable | string): RouteDefinition;
}

const register =
  (verbs: Verb[] | 'ANY'): Register =>
  (uri: string, action: unknown) =>
    add(verbs, uri, action);

const RESOURCE = [
  ['index', ['GET'], ''],
  ['create', ['GET'], '/create'],
  ['store', ['POST'], ''],
  ['show', ['GET'], '/{}'],
  ['edit', ['GET'], '/{}/edit'],
  ['update', ['PUT', 'PATCH'], '/{}'],
  ['destroy', ['DELETE'], '/{}'],
] as const satisfies [string, Verb[], string][];

export type ResourceAction = (typeof RESOURCE)[number][0];

const singular = (word: string) =>
  word
    .replace(/ies$/, 'y')
    .replace(/(?<=[^s])s$/, '')
    .replaceAll('-', '_');

/** Tujuh route CRUD sekaligus; .only() dan .except() membuang yang tidak perlu. */
export class ResourceRegistration {
  private readonly created = new Map<string, RouteDefinition>();

  constructor(
    resource: string,
    controller: Type<object>,
    actions: readonly ResourceAction[],
  ) {
    const parents = resource.split('.');
    const last = parents.pop()!;
    const base = parents.map((part) => `${part}/{${singular(part)}}/`).join('');

    for (const [action, verbs, suffix] of RESOURCE) {
      // controller tidak wajib punya ketujuhnya
      if (!actions.includes(action) || !(action in controller.prototype)) {
        continue;
      }
      const uri = `${base}${last}${suffix.replace('{}', `{${singular(last)}}`)}`;
      const definition = add([...verbs], uri, [controller, action]);
      this.created.set(action, definition.name(`${resource}.${action}`));
    }
  }

  only(actions: ResourceAction[]) {
    return this.keep((action) => actions.includes(action));
  }

  except(actions: ResourceAction[]) {
    return this.keep((action) => !actions.includes(action));
  }

  names(names: Partial<Record<ResourceAction, string>>) {
    for (const [action, name] of Object.entries(names)) {
      this.created.get(action)?.name(name);
    }
    return this;
  }

  middleware(middleware: Middleware | Middleware[]) {
    this.created.forEach((definition) => definition.middleware(middleware));
    return this;
  }

  private keep(wanted: (action: ResourceAction) => boolean) {
    for (const [action, definition] of this.created) {
      if (wanted(action as ResourceAction)) continue;
      routes.splice(routes.indexOf(definition), 1);
      this.created.delete(action);
    }
    return this;
  }
}

const ALL = RESOURCE.map(([action]) => action);
const API = ALL.filter((action) => action !== 'create' && action !== 'edit');
const root = new RouteRegistrar();

/** Facade Route seperti di Laravel. `Route::get` ditulis `Route.get`. */
export const Route = {
  get: register(['GET']),
  post: register(['POST']),
  put: register(['PUT']),
  patch: register(['PATCH']),
  delete: register(['DELETE']),
  options: register(['OPTIONS']),
  any: register('ANY'),

  match: (
    verbs: VerbInput[],
    uri: string,
    action: Closure | ControllerAction | string,
  ) =>
    add(
      verbs.map((verb) => verb.toUpperCase() as Verb),
      uri,
      action,
    ),

  /** Halaman tanpa logika: Route.view('/tentang', 'tentang', { tahun: 2026 }) */
  view: (uri: string, name: string, data?: Record<string, unknown>) =>
    add(['GET'], uri, () => view(name, data)),

  redirect: (uri: string, to: string, status = 302) =>
    add('ANY', uri, () => redirect(to, status)),
  permanentRedirect: (uri: string, to: string) =>
    add('ANY', uri, () => redirect(to, 301)),

  /** Dipanggil kalau tidak ada route lain yang cocok */
  fallback: (action: Closure) => {
    const definition = add(['GET'], '/', action);
    definition.isFallback = true;
    return definition;
  },

  resource: (name: string, controller: Type<object>) =>
    new ResourceRegistration(name, controller, ALL),
  apiResource: (name: string, controller: Type<object>) =>
    new ResourceRegistration(name, controller, API),

  middleware: root.middleware,
  prefix: root.prefix,
  name: root.name,
  where: root.where,
  controller: root.controller,
};
