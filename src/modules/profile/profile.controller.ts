import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Put,
  Redirect,
} from '@nestjs/common';
import { Inertia, InertiaHandleException } from 'inertia-nestjs';

import { Http, type HttpContext } from '~/common/http/http-context.js';
import { RequireLogin } from '~/modules/auth/auth.guards.js';
import {
  ChangePasswordDto,
  DeleteAccountDto,
  ProfileDto,
} from '~/modules/auth/dto/auth.dto.js';
import { ProfileService } from './profile.service.js';

@Controller('profile')
@RequireLogin()
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  @Inertia('Profile')
  show(@Http() http: HttpContext) {
    return this.profileService.details(http);
  }

  @Patch()
  @InertiaHandleException()
  @Redirect('/profile', 303)
  update(@Body() body: ProfileDto, @Http() http: HttpContext) {
    return this.profileService.update(body, http);
  }

  @Put('password')
  @InertiaHandleException()
  @Redirect('/profile', 303)
  changePassword(@Body() body: ChangePasswordDto, @Http() http: HttpContext) {
    return this.profileService.changePassword(body, http);
  }

  @Delete()
  @InertiaHandleException()
  @Redirect('/', 303)
  remove(@Body() body: DeleteAccountDto, @Http() http: HttpContext) {
    return this.profileService.remove(body, http);
  }
}
