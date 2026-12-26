import type { Response } from 'express';

const nameOf = (cookie: string) => cookie.slice(0, cookie.indexOf('='));

/** Meneruskan cookie ke browser; nama yang sama hanya dikirim sekali, yang terbaru. */
export function forwardCookies(res: Response, headers: Headers) {
  const incoming = headers.getSetCookie();
  if (!incoming.length) return;

  const existing = [res.getHeader('Set-Cookie') ?? []].flat().map(String);
  const latest = new Map(
    [...existing, ...incoming].map((cookie) => [nameOf(cookie), cookie]),
  );
  res.setHeader('Set-Cookie', [...latest.values()]);
}
