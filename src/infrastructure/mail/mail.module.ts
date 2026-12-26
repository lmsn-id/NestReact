import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { mailConfig } from '~/config/mail.config.js';
import { LogTransport, SmtpTransport } from './mail.transport.js';

export const MAIL = Symbol('MAIL');

@Global()
@Module({
  providers: [
    {
      provide: MAIL,
      inject: [ConfigService],
      useFactory: () => {
        const config = mailConfig();
        return config.driver === 'smtp'
          ? new SmtpTransport(config)
          : new LogTransport();
      },
    },
  ],
  exports: [MAIL],
})
export class MailModule {}
