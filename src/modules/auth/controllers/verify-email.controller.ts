import { Controller, Get, Post, Redirect } from '@nestjs/common';
import { Inertia, InertiaHandleException } from 'inertia-nestjs';

import { Http, type HttpContext } from '~/common/http/http-context.js';
import { RequireLogin, UnverifiedOnly } from '~/modules/auth/auth.guards.js';
import { VerifyEmailService } from '~/modules/auth/services/verify-email.service.js';

@Controller('verify-email')
@RequireLogin()
export class VerifyEmailController {
  constructor(private readonly verifyEmailService: VerifyEmailService) {}

  @Get()
  @UnverifiedOnly()
  @Inertia('auth/VerifyEmail')
  show() {
    return {};
  }

  @Post()
  @InertiaHandleException()
  @Redirect('/verify-email', 303)
  resend(@Http() http: HttpContext) {
    return this.verifyEmailService.resend(http);
  }
}
