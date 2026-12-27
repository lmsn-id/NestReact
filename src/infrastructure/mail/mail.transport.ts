import { Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';

import type { MailConfig } from '~/config/mail.config.js';

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface MailTransport {
  send(message: MailMessage): Promise<void>;
  /** gagal kalau server email tidak bisa dipakai */
  verify(): Promise<void>;
}

/** Untuk development: email hanya ditulis ke terminal. */
export class LogTransport implements MailTransport {
  private readonly logger = new Logger('Mail');

  send({ to, subject, text }: MailMessage) {
    this.logger.log(`\nKepada : ${to}\nSubjek : ${subject}\n\n${text}\n`);
    return Promise.resolve();
  }

  verify() {
    return Promise.resolve();
  }
}

export class SmtpTransport implements MailTransport {
  private readonly client;

  constructor(private readonly config: MailConfig) {
    this.client = createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.username
        ? { user: config.username, pass: config.password }
        : undefined,
    });
  }

  async send(message: MailMessage) {
    await this.client.sendMail({ from: this.config.from, ...message });
  }

  async verify() {
    await this.client.verify();
  }
}
