import type { NextFunction, Request, Response } from 'express';

import { localeConfig } from '~/config/locale.config.js';
import { activeHttp } from '~/support/route/request-context.js';

const COOKIE = 'locale';
const YEAR = 365 * 24 * 60 * 60 * 1000;

let config: ReturnType<typeof localeConfig> | undefined;
/** Dibaca saat pertama dipakai, setelah .env dimuat. */
export const locales = () => (config ??= localeConfig());

/** Bahasa pengunjung yang sedang dilayani; di luar permintaan = bahasa default. */
export const currentLocale = () =>
  activeHttp()?.req.locale ?? locales().default;

/** '/en/profile' -> ['en', '/profile'], '/profile' -> [null, '/profile'] */
export function splitLocale(url: string): [string | null, string] {
  const match = /^\/([^/?#]+)(?=[/?#]|$)(.*)$/s.exec(url);
  if (!match || !locales().all.includes(match[1])) return [null, url];
  const rest = match[2];
  return [match[1], rest.startsWith('/') ? rest : `/${rest}`];
}

/** Bahasa default tanpa awalan: '/profile'. Bahasa lain: '/en/profile'. */
export function localizePath(path: string, locale = currentLocale()) {
  const local = path.startsWith('/') && !path.startsWith('//');
  if (!local || path.startsWith('/api/') || splitLocale(path)[0]) return path;
  if (locale === locales().default) return path;
  return `/${locale}${path === '/' ? '' : path.replace(/^\/(?=[?#])/, '')}`;
}

function fromCookie(req: Request) {
  const value = /(?:^|;\s*)locale=([^;]*)/.exec(req.headers.cookie ?? '')?.[1];
  return value && locales().all.includes(value) ? value : null;
}

/** Form dan /api tidak membawa bahasa di alamatnya; dilihat dari halaman asalnya. */
function fromReferer(req: Request) {
  try {
    const { host, pathname } = new URL(req.headers.referer ?? '');
    if (host !== req.headers.host) return null;
    return splitLocale(pathname)[0] ?? locales().default;
  } catch {
    return null;
  }
}

/**
 * Semua route otomatis punya versi tiap bahasa: '/en' dibuang dari alamat
 * sebelum route dicocokkan, jadi src/routes tidak perlu tahu soal bahasa.
 */
export function localeMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const [prefix, rest] = splitLocale(req.url);
  const api = rest.startsWith('/api/');
  const reading = req.method === 'GET' || req.method === 'HEAD';
  const page =
    !api &&
    reading &&
    (!!req.headers['x-inertia'] || !!req.headers.accept?.includes('text/html'));
  const saved = fromCookie(req);
  const remember = (locale: string) => {
    if (saved === locale) return;
    res.cookie(COOKIE, locale, { maxAge: YEAR, sameSite: 'lax', path: '/' });
  };

  if (prefix && !api) {
    if (prefix === locales().default && reading) {
      remember(prefix); // satu halaman satu alamat: /id/x -> /x
      res.setHeader('Cache-Control', 'no-cache');
      return res.redirect(301, rest);
    }
    req.locale = prefix;
    req.url = rest;
    remember(prefix);
  } else if (page) {
    res.vary('Cookie');
    if (saved && saved !== locales().default) {
      return res.redirect(302, localizePath(req.url, saved));
    }
    req.locale = locales().default;
  } else {
    req.locale = fromReferer(req) ?? saved ?? locales().default;
  }

  keepLocale(res, req.locale);
  next();
}

/** redirect('/dashboard') di mana pun tetap di bahasa pengunjung. */
function keepLocale(res: Response, locale: string) {
  if (locale === locales().default) return;
  const redirect = res.redirect.bind(res) as (
    status: number,
    url: string,
  ) => void;
  res.redirect = (first: number | string, second?: number | string) => {
    const [status, url] =
      typeof first === 'number' ? [first, String(second)] : [302, first];
    redirect(status, localizePath(url, locale));
  };
}
