import { Body, Controller, Get, Post, Redirect } from '@nestjs/common';
import { Inertia, InertiaHandleException } from 'inertia-nestjs';

import { Http, type HttpContext } from '~/common/http/http-context.js';
import { GuestOnly } from '~/modules/auth/auth.guards.js';
import { RegisterDto } from '~/modules/auth/dto/auth.dto.js';
import { RegisterService } from '~/modules/auth/services/register.service.js';

@Controller('register')
@GuestOnly()
export class RegisterController {
  constructor(private readonly registerService: RegisterService) {}

  @Get()
  @Inertia('auth/Register')
  show() {
    return {};
  }

  @Post()
  @InertiaHandleException()
  @Redirect('/dashboard', 303)
  register(@Body() body: RegisterDto, @Http() http: HttpContext) {
    return this.registerService.register(body, http);
  }
}
