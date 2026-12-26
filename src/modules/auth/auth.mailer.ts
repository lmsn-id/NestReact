import { Inject, Injectable, Logger } from '@nestjs/common';
import { APIError } from 'better-auth/api';

import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { MAIL } from '~/infrastructure/mail/mail.module.js';
import { renderActionMail } from '~/infrastructure/mail/mail.template.js';
import type {
  MailMessage,
  MailTransport,
} from '~/infrastructure/mail/mail.transport.js';

interface Recipient {
  name: string;
  email: string;
}

function humanize(seconds: number) {
  if (seconds % 86400 === 0) return `${seconds / 86400} hari`;
  if (seconds % 3600 === 0) return `${seconds / 3600} jam`;
  if (seconds % 60 === 0) return `${seconds / 60} menit`;
  return `${seconds} detik`;
}

@Injectable()
export class AuthMailer {
  private readonly logger = new Logger(AuthMailer.name);

  constructor(
    @Inject(MAIL) private readonly mail: MailTransport,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  verifyEmail(user: Recipient, url: string) {
    return this.send({
      to: user.email,
      ...renderActionMail({
        appName: this.config.appName,
        subject: 'Verifikasi alamat email Anda',
        greeting: `Halo, ${user.name}`,
        lines: ['Tekan tombol di bawah untuk memastikan email ini milik Anda.'],
        action: { label: 'Verifikasi email', url },
        footer: `Link berlaku ${humanize(this.config.verifyEmail.ttl)}. Abaikan email ini kalau Anda tidak memintanya.`,
      }),
    });
  }

  resetPassword(user: Recipient, token: string) {
    const url = `${this.config.appUrl}/reset-password/${encodeURIComponent(token)}`;
    return this.send({
      to: user.email,
      ...renderActionMail({
        appName: this.config.appName,
        subject: 'Atur ulang password',
        greeting: `Halo, ${user.name}`,
        lines: ['Kami menerima permintaan untuk mengganti password akun Anda.'],
        action: { label: 'Buat password baru', url },
        footer: `Link berlaku ${humanize(this.config.password.resetTtl)} dan hanya bisa dipakai sekali. Kalau bukan Anda yang meminta, password tidak berubah.`,
      }),
    });
  }

  private async send(message: MailMessage) {
    try {
      await this.mail.send(message);
    } catch (error) {
      this.logger.error(`Email gagal dikirim: ${String(error)}`);
      throw new APIError('BAD_REQUEST', { code: 'MAIL_FAILED' });
    }
  }
}
