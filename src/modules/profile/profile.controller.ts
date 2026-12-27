import { Body, Controller } from '@nestjs/common';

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

  async edit() {
    return view('profile', await this.profileService.details());
  }

  async update(@Body() body: ProfileDto) {
    await this.profileService.update(body);
    return to_route('profile.edit');
  }

  async updatePassword(@Body() body: ChangePasswordDto) {
    await this.profileService.changePassword(body);
    return to_route('profile.edit');
  }

  async destroy(@Body() body: DeleteAccountDto) {
    await this.profileService.remove(body);
    return redirect('/');
  }
}
