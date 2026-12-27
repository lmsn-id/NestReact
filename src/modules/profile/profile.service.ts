import { Inject, Injectable } from '@nestjs/common';

import type { HttpContext } from '~/common/http/http-context.js';
import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { AuthActions } from '~/modules/auth/auth.actions.js';
import { AuthMailer } from '~/modules/auth/auth.mailer.js';
import type {
  ChangePasswordDto,
  DeleteAccountDto,
  ProfileDto,
} from '~/modules/auth/dto/auth.dto.js';

@Injectable()
export class ProfileService {
  constructor(
    private readonly actions: AuthActions,
    private readonly mailer: AuthMailer,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async details(http: HttpContext) {
    const accounts = await this.actions.run(http, 'name', (api, call) =>
      api.listUserAccounts(call),
    );
    const providers = accounts.map((account) => account.providerId);
    return {
      hasPassword: providers.includes('credential'),
      linked: providers.filter((name) => name !== 'credential'),
    };
  }

  async update({ name, email }: ProfileDto, http: HttpContext) {
    const { user } = http.req.auth!;
    let status = 'Profil sudah disimpan.';
    if (email !== user.email) await this.mailer.assertReady('email');

    if (name !== user.name) {
      await this.actions.run(http, 'name', (api, call) =>
        api.updateUser({ body: { name }, ...call }),
      );
    }
    if (email !== user.email) {
      await this.actions.run(http, 'email', (api, call) =>
        api.changeEmail({
          body: { newEmail: email, callbackURL: '/profile' },
          ...call,
        }),
      );
      status = `Kalau ${email} bisa dipakai, link verifikasi sudah dikirim ke sana.`;
    }
    this.actions.flash(http, status);
  }

  async changePassword(
    { currentPassword, password }: ChangePasswordDto,
    http: HttpContext,
  ) {
    const { hasPassword } = await this.details(http);
    if (hasPassword) {
      await this.actions.run(http, 'currentPassword', (api, call) =>
        api.changePassword({
          body: {
            currentPassword: currentPassword ?? '',
            newPassword: password,
            revokeOtherSessions: true,
          },
          ...call,
        }),
      );
    } else {
      await this.actions.run(http, 'password', (api, call) =>
        api.setPassword({ body: { newPassword: password }, ...call }),
      );
    }
    const revoked = hasPassword && this.config.session.driver !== 'jwt';
    this.actions.flash(
      http,
      revoked
        ? 'Password sudah disimpan. Perangkat lain otomatis keluar.'
        : 'Password sudah disimpan.',
    );
  }

  async remove({ deletePassword }: DeleteAccountDto, http: HttpContext) {
    const { hasPassword } = await this.details(http);
    await this.actions.run(http, 'deletePassword', (api, call) =>
      api.deleteUser({
        // tanpa password (akun Google/GitHub), login harus masih baru
        body: hasPassword ? { password: deletePassword || '-' } : {},
        ...call,
      }),
    );
  }
}
