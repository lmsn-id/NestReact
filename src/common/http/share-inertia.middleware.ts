import { Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { HandleInertiaRequests, InertiaService } from 'inertia-nestjs';

import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { locales } from '~/support/i18n/locale.js';
import { alternates } from '~/support/seo/seo.js';
import { OAuthService } from '~/modules/auth/services/oauth.service.js';

/** Nama bahasa dalam bahasanya sendiri: 'en' -> 'English' */
const languageName = (code: string) =>
  new Intl.DisplayNames([code], { type: 'language' }).of(code) ?? code;

/** Data yang tersedia di semua halaman lewat usePage().props */
@Injectable()
export class ShareInertia extends HandleInertiaRequests {
  constructor(
    inertia: InertiaService,
    private readonly oauth: OAuthService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {
    super(inertia);
  }

  override async share(req: unknown) {
    const { auth, locale, originalUrl, headers } = req as Request;
    const user = auth?.user;
    return Promise.resolve({
      appName: this.config.appName,
      theme:
        /(?:^|;\s*)theme=(light|dark)(?:;|$)/.exec(headers.cookie ?? '')?.[1] ??
        null,
      locale: {
        current: locale,
        default: locales().default,
        all: locales().all.map((code) => ({ code, name: languageName(code) })),
        ...alternates(originalUrl, locale), // dipakai resources/views/app.hbs
      },
      oauth: this.oauth.enabled(), // dibaca komponen SocialLogin
      minPassword: this.config.password.min,
      auth: {
        user: user
          ? {
              name: user.name,
              email: user.email,
              emailVerified: user.emailVerified,
            }
          : null,
      },
    });
  }
}
