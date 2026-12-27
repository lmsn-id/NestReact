import type { RouteDefinition } from './route.js';

const PARAM = /(\/?)\{(\w+)(\?)?\}/g;

export const paramNames = (uri: string) =>
  [...uri.matchAll(PARAM)].map((match) => match[2]);

/** where('search', '.*') boleh berisi garis miring */
const acceptsSlash = (pattern?: string) =>
  !!pattern && new RegExp(`^(?:${pattern})$`).test('a/b');

/** Bentuk Laravel ke bentuk Express: /user/{id} -> /user/:id */
export function expressPath({ uri, wheres, isFallback }: RouteDefinition) {
  if (isFallback) return `${uri === '/' ? '' : uri}/*fallback`;
  return uri.replace(PARAM, (_, slash: string, name: string, optional) => {
    const param = `${slash}${acceptsSlash(wheres[name]) ? '*' : ':'}${name}`;
    return optional ? `{${param}}` : param;
  });
}

/** Alamat tanpa memandang where(), untuk mencari route yang saling menutupi. */
function shape({ uri, wheres }: RouteDefinition) {
  const source = uri
    .split(/(\/?\{\w+\??\})/)
    .map((part) => {
      const param = /^(\/?)\{(\w+)(\?)?\}$/.exec(part);
      if (!param) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const value = acceptsSlash(wheres[param[2]]) ? '.+' : '[^/]+';
      return param[3] ? `(?:${param[1]}${value})?` : `${param[1]}${value}`;
    })
    .join('');
  return new RegExp(`^${source}$`);
}

/**
 * Route dicocokkan dari atas ke bawah. Kalau yang atas sudah menangkap alamat
 * milik yang bawah, yang bawah tidak akan pernah terbuka: lebih baik gagal di awal.
 */
export function assertReachable(routes: RouteDefinition[]) {
  routes.forEach((later, index) => {
    if (later.isFallback) return;
    const sample = later.uri.replace(PARAM, '$1~');
    const blocker = routes.slice(0, index).find((earlier) => {
      if (earlier.isFallback) return false;
      const sameVerb =
        earlier.verbs === 'ANY' ||
        (later.verbs !== 'ANY' &&
          later.verbs.some((verb) => earlier.verbs.includes(verb)));
      return sameVerb && shape(earlier).test(sample);
    });
    if (blocker) {
      throw new Error(
        `Route ${later.uri} tertutup oleh ${blocker.uri}. Tulis ${later.uri} di atasnya, atau hapus salah satu.`,
      );
    }
  });
}
