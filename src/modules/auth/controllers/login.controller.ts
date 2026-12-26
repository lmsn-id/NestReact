import { Body, Controller, Get, Post, Query, Redirect } from '@nestjs/common';
import { Inertia, InertiaHandleException } from 'inertia-nestjs';

import { Http, type HttpContext } from '~/common/http/http-context.js';
import { GuestOnly, RequireLogin } from '~/modules/auth/auth.guards.js';
import { LoginDto } from '~/modules/auth/dto/auth.dto.js';
import { LoginService } from '~/modules/auth/services/login.service.js';
import { OAuthService } from '~/modules/auth/services/oauth.service.js';

@Controller()
export class LoginController {
  constructor(
    private readonly loginService: LoginService,
    private readonly oauthService: OAuthService,
  ) {}

  @Get('login')
  @GuestOnly()
  @Inertia('auth/Login')
  show(@Query('error') error?: string) {
    return { oauthError: this.oauthService.explain(error) };
  }

  @Post('login')
  @GuestOnly()
  @InertiaHandleException()
  @Redirect('/dashboard', 303)
  login(@Body() body: LoginDto, @Http() http: HttpContext) {
    return this.loginService.login(body, http);
  }

  @Post('logout')
  @RequireLogin()
  @Redirect('/', 303)
  logout(@Http() http: HttpContext) {
    return this.loginService.logout(http);
  }
}
