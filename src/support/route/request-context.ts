import type { Type } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';

import type { HttpContext } from '~/common/http/http-context.js';

const storage = new AsyncLocalStorage<HttpContext>();

/** Dipasang di main.ts supaya request() dan auth() bisa dipanggil di mana saja. */
export function requestContext(
  req: HttpContext['req'],
  res: HttpContext['res'],
  next: () => void,
) {
  storage.run({ req, res }, next);
}

/** null kalau tidak ada permintaan, misalnya di tugas terjadwal */
export const activeHttp = () => storage.getStore() ?? null;

export function currentHttp(): HttpContext {
  const http = storage.getStore();
  if (!http) throw new Error('Hanya bisa dipanggil saat ada permintaan masuk');
  return http;
}

/** Permintaan yang sedang berjalan: request().query, request().body, request().ip */
export const request = (): HttpContext['req'] => currentHttp().req;

/** auth().user() = user yang login atau null, auth().check() = sudah login */
export const auth = () => ({
  user: () => request().auth?.user ?? null,
  id: () => request().auth?.user.id ?? null,
  check: () => !!request().auth,
  guest: () => !request().auth,
});

type Resolver = <T>(type: Type<T>) => T;
let resolver: Resolver | undefined;

/** Diisi RouteModule saat aplikasi menyala. */
export function setResolver(next: Resolver) {
  resolver = next;
}

/** Mengambil service: app(ProdukService).daftar() */
export function app<T>(type: Type<T>): T {
  if (!resolver) throw new Error('app() dipanggil sebelum aplikasi menyala');
  return resolver(type);
}
