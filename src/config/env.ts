/** Pembaca .env: nilai kosong dianggap tidak diisi, nilai salah langsung ditolak. */
type Env = NodeJS.ProcessEnv;

export function text(env: Env, key: string, fallback = ''): string {
  return env[key]?.trim() || fallback;
}

export function int(env: Env, key: string, fallback: number, min = 1): number {
  const raw = text(env, key);
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min) {
    throw new Error(`${key} harus angka bulat minimal ${min}, bukan "${raw}"`);
  }
  return value;
}

export function bool(env: Env, key: string, fallback: boolean): boolean {
  const raw = text(env, key).toLowerCase();
  if (!raw) return fallback;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  throw new Error(`${key} harus true atau false, bukan "${raw}"`);
}

export function oneOf<const T extends readonly string[]>(
  env: Env,
  key: string,
  options: T,
  fallback: T[number],
): T[number] {
  const raw = text(env, key, fallback);
  if (!options.includes(raw)) {
    throw new Error(`${key} harus salah satu dari: ${options.join(', ')}`);
  }
  return raw;
}

const UNITS = { s: 1, m: 60, h: 3600, d: 86400 } as const;

/** Durasi seperti 30s, 15m, 12h, 7d. Hasilnya detik. */
export function duration(env: Env, key: string, fallback: string): number {
  const raw = text(env, key, fallback);
  const match = /^(\d+)([smhd])$/.exec(raw);
  const seconds = match
    ? Number(match[1]) * UNITS[match[2] as keyof typeof UNITS]
    : 0;
  if (!seconds) {
    throw new Error(`${key} harus durasi seperti 30s, 15m, 12h, 7d`);
  }
  return seconds;
}
