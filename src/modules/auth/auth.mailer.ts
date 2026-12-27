import {
  Inject,
  Injectable,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { APIError } from 'better-auth/api';

import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { MAIL } from '~/infrastructure/mail/mail.module.js';
import { renderActionMail } from '~/infrastructure/mail/mail.template.js';
import { localizePath } from '~/support/i18n/locale.js';
import { __ } from '~/support/route/index.js';
import type {
  MailMessage,
  MailTransport,
} from '~/infrastructure/mail/mail.transport.js';

export const mailDown = () =>
  __('Email belum bisa dikirim. Coba lagi beberapa menit lagi.');

interface Recipient {
  name: string;
  email: string;
}

function humanize(seconds: number) {
  if (seconds % 86400 === 0) return __('{n} hari', { n: seconds / 86400 });
  if (seconds % 3600 === 0) return __('{n} jam', { n: seconds / 3600 });
  if (seconds % 60 === 0) return __('{n} menit', { n: seconds / 60 });
  return __('{n} detik', { n: seconds });
}

@Injectable()
export class AuthMailer {
  private readonly logger = new Logger(AuthMailer.name);
  private readyUntil = 0;

  constructor(
    @Inject(MAIL) private readonly mail: MailTransport,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  /**
   * Email dikirim di latar, jadi kegagalannya tidak sampai ke pengguna. Dicek
   * lebih dulu, sama untuk email terdaftar atau tidak, supaya tidak membocorkan.
   */
  async assertReady(field: string) {
    if (Date.now() > this.readyUntil) {
      try {
        await this.mail.verify();
        this.readyUntil = Date.now() + 60_000;
      } catch (error) {
        this.logger.error(`Server email tidak siap: ${String(error)}`);
        throw new UnprocessableEntityException({
          errors: { [field]: mailDown() },
        });
      }
    }
  }

  verifyEmail(user: Recipient, url: string) {
    return this.send({
      to: user.email,
      ...renderActionMail({
        appName: this.config.appName,
        subject: __('Verifikasi alamat email Anda'),
        greeting: __('Halo, {name}', { name: user.name }),
        lines: [
          __('Tekan tombol di bawah untuk memastikan email ini milik Anda.'),
        ],
        action: { label: __('Verifikasi email'), url },
        footer: __(
          'Link berlaku {lama}. Abaikan email ini kalau Anda tidak memintanya.',
          { lama: humanize(this.config.verifyEmail.ttl) },
        ),
      }),
    });
  }

  resetPassword(user: Recipient, token: string) {
    const path = `/reset-password/${encodeURIComponent(token)}`;
    const url = `${this.config.appUrl}${localizePath(path)}`;
    return this.send({
      to: user.email,
      ...renderActionMail({
        appName: this.config.appName,
        subject: __('Atur ulang password'),
        greeting: __('Halo, {name}', { name: user.name }),
        lines: [
          __('Kami menerima permintaan untuk mengganti password akun Anda.'),
        ],
        action: { label: __('Buat password baru'), url },
        footer: __(
          'Link berlaku {lama} dan hanya bisa dipakai sekali. Kalau bukan Anda yang meminta, password tidak berubah.',
          { lama: humanize(this.config.password.resetTtl) },
        ),
      }),
    });
  }

  private async send(message: MailMessage) {
    try {
      await this.mail.send(message);
    } catch (error) {
      this.readyUntil = 0;
      this.logger.error(`Email gagal dikirim: ${String(error)}`);
      throw new APIError('BAD_REQUEST', { code: 'MAIL_FAILED' });
    }
  }
}
