import { Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { HandleInertiaRequests, InertiaService } from 'inertia-nestjs';

import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { OAuthService } from '~/modules/auth/services/oauth.service.js';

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
    const user = (req as Request).auth?.user;
    return Promise.resolve({
      appName: this.config.appName,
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
