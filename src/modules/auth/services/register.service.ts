import { Injectable } from '@nestjs/common';

import type { HttpContext } from '~/common/http/http-context.js';
import { AuthActions } from '~/modules/auth/auth.actions.js';
import type { RegisterDto } from '~/modules/auth/dto/auth.dto.js';

@Injectable()
export class RegisterService {
  constructor(private readonly actions: AuthActions) {}

  async register({ name, email, password }: RegisterDto, http: HttpContext) {
    await this.actions.run(http, 'email', (api, call) =>
      api.signUpEmail({
        body: { name, email, password, callbackURL: '/dashboard' },
        ...call,
      }),
    );
  }
}
