import { routes } from './registry.js';

export type RouteParams = Record<string, string | number>;

/**
 * Alamat route bernama. Parameter yang tidak ada di alamat menjadi query string:
 * route('produk.show', { id: 1, tab: 'foto' }) -> http://.../produk/1?tab=foto
 */
export function route(name: string, params: RouteParams = {}, absolute = true) {
  const found = routes.find((item) => item.nameValue === name);
  if (!found) throw new Error(`Route [${name}] not defined.`);

  const rest = { ...params };
  const path = found.uri.replace(
    /\/?\{(\w+)(\?)?\}/g,
    (whole, key: string, optional?: string) => {
      const value = rest[key];
      delete rest[key];
      if (value !== undefined) {
        const slash = whole.startsWith('/') ? '/' : '';
        return slash + encodeURIComponent(value);
      }
      if (optional) return '';
      throw new Error(`Route [${name}] butuh parameter "${key}"`);
    },
  );
  const query = new URLSearchParams(
    Object.entries(rest).map(([key, value]) => [key, String(value)]),
  ).toString();
  const base = absolute
    ? new URL(process.env.APP_URL || 'http://localhost:3000').origin
    : '';
  return `${base}${path || '/'}${query ? `?${query}` : ''}`;
}
