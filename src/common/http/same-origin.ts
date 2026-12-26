import type { NextFunction, Request, Response } from 'express';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

function originHost(req: Request) {
  const source = req.headers.origin ?? req.headers.referer;
  if (!source) return null;
  try {
    return new URL(source).host;
  } catch {
    return '';
  }
}

/** Perlindungan CSRF: permintaan yang mengubah data harus berasal dari situs ini. */
export function sameOrigin(appUrl: string) {
  const appHost = new URL(appUrl).host;

  return (req: Request, res: Response, next: NextFunction) => {
    // /api/auth punya pemeriksaan origin sendiri dari Better Auth
    if (SAFE.has(req.method) || req.path.startsWith('/api/auth/')) {
      return next();
    }
    const host = originHost(req);
    const allowed =
      host === null
        ? !req.headers.cookie // bukan browser, tidak membawa session
        : host === appHost || host === req.headers.host;
    if (allowed) return next();
    res
      .status(403)
      .json({ statusCode: 403, message: 'Asal permintaan ditolak' });
  };
}
