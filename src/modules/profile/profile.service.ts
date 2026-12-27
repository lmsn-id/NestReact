import { Inject, Injectable } from '@nestjs/common';

import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { AuthActions } from '~/modules/auth/auth.actions.js';
import { AuthMailer } from '~/modules/auth/auth.mailer.js';
import type {
  ChangePasswordDto,
  DeleteAccountDto,
  ProfileDto,
} from '~/modules/auth/dto/auth.dto.js';
import { __, request } from '~/support/route/index.js';

@Injectable()
export class ProfileService {
  constructor(
    private readonly actions: AuthActions,
    private readonly mailer: AuthMailer,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async details() {
    const accounts = await this.actions.perform('name', (api, call) =>
      api.listUserAccounts(call),
    );
    const providers = accounts.map((account) => account.providerId);
    return {
      hasPassword: providers.includes('credential'),
      linked: providers.filter((name) => name !== 'credential'),
    };
  }

  async update({ name, email }: ProfileDto) {
    const { user } = request().auth!;
    let status = __('Profil sudah disimpan.');
    if (email !== user.email) await this.mailer.assertReady('email');

    if (name !== user.name) {
      await this.actions.perform('name', (api, call) =>
        api.updateUser({ body: { name }, ...call }),
      );
    }
    if (email !== user.email) {
      await this.actions.perform('email', (api, call) =>
        api.changeEmail({
          body: { newEmail: email, callbackURL: '/profile' },
          ...call,
        }),
      );
      status = __(
        'Kalau {email} bisa dipakai, link verifikasi sudah dikirim ke sana.',
        { email },
      );
    }
    this.actions.message(status);
  }

  async changePassword({ currentPassword, password }: ChangePasswordDto) {
    const { hasPassword } = await this.details();
    if (hasPassword) {
      await this.actions.perform('currentPassword', (api, call) =>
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
      await this.actions.perform('password', (api, call) =>
        api.setPassword({ body: { newPassword: password }, ...call }),
      );
    }
    const revoked = hasPassword && this.config.session.driver !== 'jwt';
    this.actions.message(
      revoked
        ? 'Password sudah disimpan. Perangkat lain otomatis keluar.'
        : 'Password sudah disimpan.',
    );
  }

  async remove({ deletePassword }: DeleteAccountDto) {
    const { hasPassword } = await this.details();
    await this.actions.perform('deletePassword', (api, call) =>
      api.deleteUser({
        // tanpa password (akun Google/GitHub), login harus masih baru
        body: hasPassword ? { password: deletePassword || '-' } : {},
        ...call,
      }),
    );
  }
}
