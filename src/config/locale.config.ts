import { text } from './env.js';

/** Bahasa yang dipakai menulis kode dan lang/id.json; bahasa lain dibuat dari sini. */
export const SOURCE_LOCALE = 'id';

export function localeConfig(env: NodeJS.ProcessEnv = process.env) {
  const all = text(env, 'APP_LOCALES', 'id,en')
    .split(',')
    .map((code) => code.trim())
    .filter(Boolean);
  const wrong = all.find((code) => !/^[a-z]{2,3}(-[A-Z]{2})?$/.test(code));
  if (wrong) {
    throw new Error(`APP_LOCALES: "${wrong}" salah. Contoh: id,en,zh`);
  }
  const fallback = text(env, 'APP_LOCALE', all[0]);
  if (!all.includes(fallback)) {
    throw new Error(`APP_LOCALE=${fallback} harus ada di APP_LOCALES`);
  }
  return { all: [...new Set(all)], default: fallback };
}
