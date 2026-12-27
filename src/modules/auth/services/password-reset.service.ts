import { Injectable } from '@nestjs/common';

import type { HttpContext } from '~/common/http/http-context.js';
import { AuthActions } from '~/modules/auth/auth.actions.js';
import { AuthMailer } from '~/modules/auth/auth.mailer.js';
import type { ResetPasswordDto } from '~/modules/auth/dto/auth.dto.js';

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly actions: AuthActions,
    private readonly mailer: AuthMailer,
  ) {}

  async sendLink(email: string, http: HttpContext) {
    await this.mailer.assertReady('email');
    await this.actions.run(http, 'email', (api, call) =>
      api.requestPasswordReset({ body: { email }, ...call }),
    );
    // jawaban selalu sama, supaya tidak ketahuan email mana yang terdaftar
    this.actions.flash(
      http,
      'Kalau email itu terdaftar, link reset sudah kami kirim.',
    );
  }

  async reset({ token, password }: ResetPasswordDto, http: HttpContext) {
    await this.actions.run(http, 'token', (api, call) =>
      api.resetPassword({ body: { token, newPassword: password }, ...call }),
    );
    this.actions.flash(http, 'Password sudah diganti. Silakan masuk.');
  }
}
