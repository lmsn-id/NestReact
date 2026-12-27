import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import type { HttpContext } from '~/common/http/http-context.js';
import { takeIntended } from '~/common/http/redirect.js';
import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { AuthActions } from '~/modules/auth/auth.actions.js';
import { __ } from '~/support/route/index.js';

export type OAuthProvider = keyof AuthConfig['oauth'];

const ERRORS: Record<string, () => string> = {
  access_denied: () => __('Login dibatalkan.'),
  account_not_linked: () =>
    __(
      'Email ini sudah terdaftar tetapi belum diverifikasi. Masuk dengan password lalu verifikasi email dulu.',
    ),
  email_not_found: () => __('Akun itu tidak membagikan alamat email.'),
};

@Injectable()
export class OAuthService {
  constructor(
    private readonly actions: AuthActions,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  /** Provider yang kredensialnya terisi di .env */
  enabled() {
    const { oauth } = this.config;
    return (Object.keys(oauth) as OAuthProvider[]).filter((key) => oauth[key]);
  }

  /** Alamat halaman izin Google atau GitHub */
  async start(name: string, http: HttpContext) {
    const provider = this.enabled().find((key) => key === name);
    if (!provider) throw new NotFoundException();

    const { url } = await this.actions.run(http, 'email', (api, call) =>
      api.signInSocial({
        body: {
          provider,
          callbackURL: takeIntended(http, '/dashboard'),
          errorCallbackURL: '/login',
        },
        ...call,
      }),
    );
    return { url: url! };
  }

  /** Pesan untuk ?error= yang dibawa kembali ke halaman login */
  explain(error: unknown) {
    if (typeof error !== 'string' || !error) return null;
    return ERRORS[error]?.() ?? __('Login lewat akun lain gagal. Coba lagi.');
  }
}
