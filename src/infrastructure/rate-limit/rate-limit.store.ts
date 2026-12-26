export interface RateLimitRule {
  /** jumlah percobaan yang boleh */
  max: number;
  /** lama jendela / penguncian dalam detik */
  seconds: number;
  /**
   * true  = hitungan mundur mulai dari percobaan terakhir yang masih boleh,
   *         jadi pengunci selalu selama `seconds` penuh (login)
   * false = jendela tetap sejak percobaan pertama (API umum)
   */
  sliding: boolean;
}

export interface RateLimitResult {
  allowed: boolean;
  /** detik sampai boleh mencoba lagi */
  retryAfter: number;
}

/**
 * Satu percobaan dihitung secara atomik SEBELUM pekerjaan dijalankan, supaya
 * banyak permintaan bersamaan tidak bisa melewati batas.
 */
export interface RateLimitStore {
  hit(key: string, rule: RateLimitRule): Promise<RateLimitResult>;
  clear(key: string): Promise<void>;
}

export interface Counter {
  attempts: number;
  expiresAt: number;
}

export const RATE_LIMIT_STORE = Symbol('RATE_LIMIT_STORE');

/** Aturan bersama untuk store memory dan database. */
export function advance(
  current: Counter | undefined,
  rule: RateLimitRule,
  now: number,
): { next: Counter; result: RateLimitResult } {
  const fresh = now + rule.seconds * 1000;
  if (!current || current.expiresAt <= now) {
    return {
      next: { attempts: 1, expiresAt: fresh },
      result: { allowed: true, retryAfter: 0 },
    };
  }
  if (current.attempts >= rule.max) {
    return {
      next: current,
      result: {
        allowed: false,
        retryAfter: Math.ceil((current.expiresAt - now) / 1000),
      },
    };
  }
  return {
    next: {
      attempts: current.attempts + 1,
      expiresAt: rule.sliding ? fresh : current.expiresAt,
    },
    result: { allowed: true, retryAfter: 0 },
  };
}
