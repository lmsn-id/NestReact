import { Controller, Param, Post, Redirect } from '@nestjs/common';

import { Http, type HttpContext } from '~/common/http/http-context.js';
import { GuestOnly } from '~/modules/auth/auth.guards.js';
import { OAuthService } from '~/modules/auth/services/oauth.service.js';

@Controller('oauth')
@GuestOnly()
export class OAuthController {
  constructor(private readonly oauthService: OAuthService) {}

  @Post(':provider')
  @Redirect('/login', 303)
  start(@Param('provider') provider: string, @Http() http: HttpContext) {
    return this.oauthService.start(provider, http);
  }
}
