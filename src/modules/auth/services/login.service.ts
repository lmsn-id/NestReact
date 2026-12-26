import { Injectable } from '@nestjs/common';

import type { HttpContext } from '~/common/http/http-context.js';
import { takeIntended } from '~/common/http/redirect.js';
import { AuthActions } from '~/modules/auth/auth.actions.js';
import type { LoginDto } from '~/modules/auth/dto/auth.dto.js';

@Injectable()
export class LoginService {
  constructor(private readonly actions: AuthActions) {}

  async login({ email, password, remember }: LoginDto, http: HttpContext) {
    await this.actions.run(http, 'email', (api, call) =>
      api.signInEmail({
        body: { email, password, rememberMe: remember ?? false },
        ...call,
      }),
    );
    return { url: takeIntended(http, '/dashboard') };
  }

  async logout(http: HttpContext) {
    await this.actions.run(http, 'email', (api, call) => api.signOut(call));
  }
}
