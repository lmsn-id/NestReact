import { symmetricDecodeJWT, symmetricEncodeJWT } from 'better-auth/crypto';

import type { AuthSession } from '~/modules/auth/better-auth.factory.js';

const SALT = 'app.session-token';
const ONE_DAY = 86_400;

interface Claims {
  sub: string;
  sid: string;
  name: string;
  email: string;
  picture: string | null;
  verified: boolean;
  /** waktu akun dibuat dan waktu login, epoch detik */
  since: number;
  login: number;
  exp: number;
}

const seconds = (date: Date) => Math.floor(new Date(date).getTime() / 1000);
const date = (epoch: number) => new Date(epoch * 1000);

/**
 * Token session gaya Auth.js v5: JWE (dir, A256CBC-HS512) yang berisi user.
 * Setiap encode() menghasilkan iat, exp, dan jti baru, jadi nilainya selalu berubah.
 */
export class JwtCodec {
  constructor(
    private readonly secret: string,
    private readonly maxAge: number,
  ) {}

  /** `remember` false = tanpa "Ingat saya", paling lama satu hari */
  encode({ session, user }: AuthSession, remember: boolean) {
    const claims: Omit<Claims, 'exp'> = {
      sub: user.id,
      sid: session.id,
      name: user.name,
      email: user.email,
      picture: user.image ?? null,
      verified: user.emailVerified,
      since: seconds(user.createdAt),
      login: seconds(session.createdAt),
    };
    const maxAge = remember ? this.maxAge : Math.min(this.maxAge, ONE_DAY);
    return symmetricEncodeJWT(claims, this.secret, SALT, maxAge);
  }

  async decode(token: string): Promise<AuthSession | null> {
    const claims = await symmetricDecodeJWT<Claims>(token, this.secret, SALT);
    if (!claims || claims.exp * 1000 <= Date.now()) return null;

    return {
      session: {
        id: claims.sid,
        token,
        userId: claims.sub,
        createdAt: date(claims.login),
        updatedAt: date(claims.login),
        expiresAt: date(claims.exp),
      },
      user: {
        id: claims.sub,
        name: claims.name,
        email: claims.email,
        image: claims.picture,
        emailVerified: claims.verified,
        createdAt: date(claims.since),
        updatedAt: date(claims.since),
      },
    };
  }
}
