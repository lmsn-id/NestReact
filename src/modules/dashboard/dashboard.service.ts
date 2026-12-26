import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import type { HttpContext } from '~/common/http/http-context.js';
import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { AuthActions } from '~/modules/auth/auth.actions.js';

@Injectable()
export class DashboardService {
  constructor(
    private readonly actions: AuthActions,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async overview(http: HttpContext) {
    const { session } = http.req.auth!;
    const { session: options, jwt, rateLimit } = this.config;

    return {
      session: {
        driver: options.driver,
        ttl: this.stateless ? jwt.maxAge : options.ttl,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
      },
      limit: { ...rateLimit.login, store: rateLimit.store },
      devices: await this.devices(http),
    };
  }

  async revokeOthers(http: HttpContext) {
    if (this.stateless) throw new NotFoundException();
    await this.actions.run(http, 'session', (api, call) =>
      api.revokeOtherSessions(call),
    );
    this.actions.flash(http, 'Semua perangkat lain sudah keluar.');
  }

  async revoke(id: string, http: HttpContext) {
    const sessions = this.stateless ? [] : await this.sessions(http);
    const target = sessions.find((item) => item.id === id);
    if (!target) throw new NotFoundException();
    await this.actions.run(http, 'session', (api, call) =>
      api.revokeSession({ body: { token: target.token }, ...call }),
    );
    this.actions.flash(http, 'Perangkat itu sudah keluar.');
  }

  /** Mode jwt tidak menyimpan session, jadi tidak ada daftar perangkat */
  private get stateless() {
    return this.config.session.driver === 'jwt';
  }

  private async devices(http: HttpContext) {
    if (this.stateless) return null;
    const current = http.req.auth!.session.id;
    // token tidak pernah dikirim ke halaman, cukup id-nya
    return (await this.sessions(http)).map((item) => ({
      id: item.id,
      ip: item.ipAddress || null,
      userAgent: item.userAgent || null,
      lastUsedAt: item.updatedAt,
      current: item.id === current,
    }));
  }

  private sessions(http: HttpContext) {
    return this.actions.run(http, 'session', (api, call) =>
      api.listSessions(call),
    );
  }
}
