import { Injectable } from '@nestjs/common';

import type { HttpContext } from '~/common/http/http-context.js';
import { AuthActions } from '~/modules/auth/auth.actions.js';

@Injectable()
export class VerifyEmailService {
  constructor(private readonly actions: AuthActions) {}

  async resend(http: HttpContext) {
    const { email } = http.req.auth!.user;
    await this.actions.run(http, 'email', (api, call) =>
      api.sendVerificationEmail({
        body: { email, callbackURL: '/dashboard' },
        ...call,
      }),
    );
    this.actions.flash(http, 'Link baru sudah dikirim.');
  }
}
