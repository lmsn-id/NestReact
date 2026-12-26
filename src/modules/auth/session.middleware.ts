import { Inject, Injectable, type NestMiddleware } from '@nestjs/common';
import { fromNodeHeaders } from 'better-auth/node';
import type { NextFunction, Request, Response } from 'express';

import { forwardCookies } from '~/common/http/forward-cookies.js';
import { AUTH, type Auth } from './better-auth.factory.js';

/** Membaca session sekali per permintaan dan meneruskan cookie yang diperbarui. */
@Injectable()
export class SessionMiddleware implements NestMiddleware {
  constructor(@Inject(AUTH) private readonly auth: Auth) {}

  async use(req: Request, res: Response, next: NextFunction) {
    req.auth = null;
    if (req.headers.cookie?.includes('app.session_token=')) {
      const { headers, response } = await this.auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
        returnHeaders: true,
      });
      forwardCookies(res, headers);
      req.auth = response;
      // halaman setelah login tidak boleh muncul lagi lewat tombol Back
      if (response) res.setHeader('Cache-Control', 'no-store');
    }
    next();
  }
}
