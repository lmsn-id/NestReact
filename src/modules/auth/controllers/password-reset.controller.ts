import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Redirect,
} from '@nestjs/common';
import { Inertia, InertiaHandleException } from 'inertia-nestjs';

import { Http, type HttpContext } from '~/common/http/http-context.js';
import { GuestOnly } from '~/modules/auth/auth.guards.js';
import { EmailDto, ResetPasswordDto } from '~/modules/auth/dto/auth.dto.js';
import { PasswordResetService } from '~/modules/auth/services/password-reset.service.js';

@Controller()
@GuestOnly()
export class PasswordResetController {
  constructor(private readonly passwordResetService: PasswordResetService) {}

  @Get('forgot-password')
  @Inertia('auth/ForgotPassword')
  showRequest() {
    return {};
  }

  @Post('forgot-password')
  @InertiaHandleException()
  @Redirect('/forgot-password', 303)
  sendLink(@Body() { email }: EmailDto, @Http() http: HttpContext) {
    return this.passwordResetService.sendLink(email, http);
  }

  @Get('reset-password/:token')
  @Header('Referrer-Policy', 'no-referrer') // token ada di alamat
  @Inertia('auth/ResetPassword')
  showReset(@Param('token') token: string) {
    return { token };
  }

  @Post('reset-password')
  @InertiaHandleException()
  @Redirect('/login', 303)
  reset(@Body() body: ResetPasswordDto, @Http() http: HttpContext) {
    return this.passwordResetService.reset(body, http);
  }
}
