import { Inject, Injectable } from '@nestjs/common';
import {
  AfterHook,
  Hook,
  type AuthHookContext,
} from '@thallesp/nestjs-better-auth';

import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import type { AuthSession } from '~/modules/auth/better-auth.factory.js';
import { JwtCodec } from '~/modules/auth/session/jwt.codec.js';

/**
 * Menulis token JWT ke cookie:
 * - saat login, daftar, atau data user berubah
 * - setiap kali session dibaca, supaya signature baru dan masa berlaku diperpanjang
 */
@Hook()
@Injectable()
export class JwtSessionHook {
  private readonly codec: JwtCodec;
  private readonly enabled: boolean;
  private readonly checkVerified: boolean;

  constructor(@Inject(AUTH_CONFIG) config: AuthConfig) {
    this.codec = new JwtCodec(config.secret, config.jwt.maxAge);
    this.enabled = config.session.driver === 'jwt';
    this.checkVerified = config.verifyEmail.enabled;
  }

  @AfterHook()
  async sign(ctx: AuthHookContext) {
    if (!this.enabled) return;
    const current = (ctx.context.newSession ??
      (ctx.path === '/get-session' ? ctx.context.returned : null)) as
      AuthSession | null | undefined;
    if (!current?.session || !current.user) return;

    const reading = ctx.path === '/get-session';
    if (reading) current.user = await this.verified(ctx, current.user);

    const { secret, authCookies } = ctx.context;
    const { sessionToken, dontRememberToken } = authCookies;
    const remember = !(await this.isTemporary(ctx, dontRememberToken.name));

    await ctx.setSignedCookie(
      sessionToken.name,
      await this.codec.encode(current, remember),
      secret,
      {
        ...sessionToken.attributes,
        maxAge: remember ? sessionToken.attributes.maxAge : undefined,
      },
    );
    if (reading) {
      // token hanya boleh ada di cookie HttpOnly, tidak di JSON yang terbaca JavaScript
      return ctx.json({
        ...current,
        session: { ...current.session, token: '' },
      });
    }
  }

  /**
   * Link verifikasi bisa dibuka di perangkat lain, jadi token yang masih
   * berkata "belum" dicocokkan ke database. Setelah terverifikasi tidak lagi.
   */
  private async verified(ctx: AuthHookContext, user: AuthSession['user']) {
    if (user.emailVerified || !this.checkVerified) return user;
    const latest = await ctx.context.internalAdapter.findUserById(user.id);
    return latest?.emailVerified ? { ...user, emailVerified: true } : user;
  }

  /** Login tanpa "Ingat saya": dari form login atau dari cookie penandanya */
  private async isTemporary(ctx: AuthHookContext, cookie: string) {
    const body = ctx.body as { rememberMe?: boolean } | undefined;
    if (ctx.path === '/sign-in/email') return body?.rememberMe === false;
    if (ctx.path === '/sign-up/email' || ctx.path.startsWith('/callback')) {
      return false;
    }
    return !!(await ctx.getSignedCookie(cookie, ctx.context.secret));
  }
}
