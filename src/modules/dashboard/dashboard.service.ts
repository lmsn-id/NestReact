import { Inject, Injectable, NotFoundException } from '@nestjs/common';

import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { AuthActions } from '~/modules/auth/auth.actions.js';
import { request } from '~/support/route/index.js';

@Injectable()
export class DashboardService {
  constructor(
    private readonly actions: AuthActions,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async overview() {
    const { session } = request().auth!;
    const { session: options, jwt, rateLimit } = this.config;

    return {
      session: {
        driver: options.driver,
        ttl: this.stateless ? jwt.maxAge : options.ttl,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
      },
      limit: { ...rateLimit.login, store: rateLimit.store },
      devices: await this.devices(),
    };
  }

  async revokeOthers() {
    if (this.stateless) throw new NotFoundException();
    await this.actions.perform('session', (api, call) =>
      api.revokeOtherSessions(call),
    );
    this.actions.message('Semua perangkat lain sudah keluar.');
  }

  async revoke(id: string) {
    const sessions = this.stateless ? [] : await this.sessions();
    const target = sessions.find((item) => item.id === id);
    if (!target) throw new NotFoundException();
    await this.actions.perform('session', (api, call) =>
      api.revokeSession({ body: { token: target.token }, ...call }),
    );
    this.actions.message('Perangkat itu sudah keluar.');
  }

  /** Mode jwt tidak menyimpan session, jadi tidak ada daftar perangkat */
  private get stateless() {
    return this.config.session.driver === 'jwt';
  }

  private async devices() {
    if (this.stateless) return null;
    const current = request().auth!.session.id;
    // token tidak pernah dikirim ke halaman, cukup id-nya
    return (await this.sessions()).map((item) => ({
      id: item.id,
      ip: item.ipAddress || null,
      userAgent: item.userAgent || null,
      lastUsedAt: item.updatedAt,
      current: item.id === current,
    }));
  }

  private sessions() {
    return this.actions.perform('session', (api, call) =>
      api.listSessions(call),
    );
  }
}
