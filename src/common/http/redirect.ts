import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';

import type { HttpContext } from './http-context.js';

/** Dilempar guard untuk memindahkan pengunjung; klien JSON mendapat status aslinya. */
export class RedirectException extends HttpException {
  constructor(
    readonly to: string,
    status: number,
    message: string,
    readonly rememberIntended = false,
  ) {
    super({ statusCode: status, message }, status);
  }
}

const INTENDED = 'app.intended';

/** Hanya alamat di situs ini, supaya tidak bisa dipakai mengalihkan ke situs lain. */
function isLocalPath(path: string) {
  return /^\/(?![/\\])[^\\\r\n]*$/.test(path);
}

/** Halaman yang tadinya ingin dibuka sebelum diminta login. Dipakai sekali. */
export function takeIntended({ req, res }: HttpContext, fallback: string) {
  const match = /(?:^|;\s*)app\.intended=([^;]*)/.exec(
    req.headers.cookie ?? '',
  );
  if (!match) return fallback;
  res.clearCookie(INTENDED, { path: '/' });
  try {
    const path = decodeURIComponent(match[1]);
    return isLocalPath(path) ? path : fallback;
  } catch {
    return fallback;
  }
}

@Catch(RedirectException)
export class RedirectFilter implements ExceptionFilter<RedirectException> {
  catch(exception: RedirectException, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    if (!req.headers['x-inertia'] && !req.accepts('html')) {
      res.status(exception.getStatus()).json(exception.getResponse());
      return;
    }
    if (exception.rememberIntended && req.method === 'GET') {
      const options: CookieOptions = {
        httpOnly: true,
        sameSite: 'lax',
        secure: req.secure,
        maxAge: 10 * 60 * 1000,
        path: '/',
      };
      res.cookie(INTENDED, req.originalUrl, options);
    }
    res.redirect(303, exception.to);
  }
}
