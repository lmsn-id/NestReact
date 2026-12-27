import { Body, Controller } from '@nestjs/common';

import { Http, type HttpContext } from '~/common/http/http-context.js';
import {
  ChangePasswordDto,
  DeleteAccountDto,
  ProfileDto,
} from '~/modules/auth/dto/auth.dto.js';
import { redirect, to_route, view } from '~/support/route/index.js';
import { ProfileService } from './profile.service.js';

/** Alamat dan middleware-nya ada di src/routes/web.ts */
@Controller()
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  async edit(@Http() http: HttpContext) {
    return view('profile', await this.profileService.details(http));
  }

  async update(@Body() body: ProfileDto, @Http() http: HttpContext) {
    await this.profileService.update(body, http);
    return to_route('profile.edit');
  }

  async updatePassword(
    @Body() body: ChangePasswordDto,
    @Http() http: HttpContext,
  ) {
    await this.profileService.changePassword(body, http);
    return to_route('profile.edit');
  }

  async destroy(@Body() body: DeleteAccountDto, @Http() http: HttpContext) {
    await this.profileService.remove(body, http);
    return redirect('/');
  }
}
