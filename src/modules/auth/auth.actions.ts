import {
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { isAPIError } from 'better-auth/api';
import { fromNodeHeaders } from 'better-auth/node';
import { InertiaService } from 'inertia-nestjs';

import { forwardCookies } from '~/common/http/forward-cookies.js';
import type { HttpContext } from '~/common/http/http-context.js';
import { AUTH_CONFIG, type AuthConfig } from '~/config/auth.config.js';
import { translateValues } from '~/support/i18n/translate.js';
import { __ } from '~/support/route/index.js';
import { currentHttp } from '~/support/route/request-context.js';
import { mailDown } from './auth.mailer.js';
import { AUTH, type Auth } from './better-auth.factory.js';

interface ApiErrorBody {
  code?: string;
  message?: string;
  retryAfter?: number;
}

type Action<T> = (
  api: Auth['api'],
  call: { headers: Headers; returnHeaders: true },
) => Promise<{ headers: Headers; response: T }>;

/**
 * Jembatan antara service dan Better Auth: meneruskan cookie ke browser dan
 * mengubah kode kesalahan menjadi pesan di bawah input yang tepat.
 */
@Injectable()
export class AuthActions {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
    private readonly inertia: InertiaService,
  ) {}

  /** run() untuk permintaan yang sedang berjalan, tanpa meneruskan http */
  perform<T>(field: string, action: Action<T>) {
    return this.run(currentHttp(), field, action);
  }

  /** flash() untuk permintaan yang sedang berjalan */
  message(status: string) {
    this.flash(currentHttp(), status);
  }

  /** Pesan sekali tampil di halaman berikutnya */
  flash({ res }: HttpContext, status: string) {
    this.inertia.flash(res, translateValues({ status }));
  }

  /** `field` = input yang menampilkan kesalahan */
  async run<T>(
    { req, res }: HttpContext,
    field: string,
    action: Action<T>,
  ): Promise<T> {
    try {
      const { headers, response } = await action(this.auth.api, {
        headers: fromNodeHeaders(req.headers),
        returnHeaders: true,
      });
      forwardCookies(res, headers);
      return response;
    } catch (error) {
      if (!isAPIError(error) || error.statusCode >= 500) throw error;
      throw new UnprocessableEntityException({
        errors: this.explain((error.body ?? {}) as ApiErrorBody, field),
      });
    }
  }

  private explain(body: ApiErrorBody, field: string): Record<string, string> {
    switch (body.code) {
      case 'TOO_MANY_ATTEMPTS':
        return {
          [field]: body.message ?? __('Terlalu banyak percobaan.'),
          retryAfter: String(body.retryAfter ?? 60),
        };
      case 'INVALID_EMAIL_OR_PASSWORD':
        return { [field]: __('Email atau password tidak cocok.') };
      case 'INVALID_PASSWORD':
        return { [field]: __('Password saat ini salah.') };
      case 'SESSION_EXPIRED':
        return { [field]: __('Demi keamanan, keluar lalu masuk lagi dulu.') };
      case 'USER_ALREADY_EXISTS':
      case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
        return { email: __('Email ini sudah terdaftar.') };
      case 'PASSWORD_TOO_SHORT':
        return {
          password: __('Password minimal {min} karakter.', {
            min: this.config.password.min,
          }),
        };
      case 'PASSWORD_TOO_LONG':
        return { password: __('Password maksimal 128 karakter.') };
      case 'INVALID_TOKEN':
      case 'TOKEN_EXPIRED':
        return {
          [field]: __(
            'Link sudah kedaluwarsa atau pernah dipakai. Minta link baru.',
          ),
        };
      case 'EMAIL_ALREADY_VERIFIED':
        return { [field]: __('Email sudah terverifikasi.') };
      case 'MAIL_FAILED':
        return { [field]: mailDown() };
      default:
        return { [field]: __('Permintaan tidak bisa diproses. Coba lagi.') };
    }
  }
}
