import type { NextFunction, Request, Response } from 'express';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createTranslator } from 'use-intl/core';

import { SOURCE_LOCALE } from '~/config/locale.config.js';
import { currentLocale } from './locale.js';

type Params = Record<string, string | number>;
type Dictionary = Record<string, string>;

const cache = new Map<string, { time: number; texts: Dictionary }>();

/** lang/server/en.json: { "Teks Indonesia": "English text" } */
function dictionary(locale: string): Dictionary {
  const known = cache.get(locale);
  // saat development file dibaca ulang kalau skrip i18n memperbaruinya
  if (known && process.env.NODE_ENV === 'production') return known.texts;
  const file = join(process.cwd(), 'lang/server', `${locale}.json`);
  try {
    const time = statSync(file).mtimeMs;
    if (known?.time === time) return known.texts;
    const texts = JSON.parse(readFileSync(file, 'utf8')) as Dictionary;
    cache.set(locale, { time, texts });
    return texts;
  } catch {
    const texts = known?.texts ?? {}; // belum dibuat, atau sedang ditulis
    cache.set(locale, { time: 0, texts });
    return texts;
  }
}

/**
 * Seperti __() di Laravel: tulis bahasa Indonesia, tampil sesuai bahasa pengunjung.
 *   __('Produk disimpan.')
 *   __('Minimal {min} karakter.', { min: 8 })
 */
export function __(text: string, params?: Params): string {
  const locale = currentLocale();
  const found = locale === SOURCE_LOCALE ? text : dictionary(locale)[text];
  const message = found ?? text;
  if (!params) return message;
  const translate = createTranslator({
    locale: found === undefined ? SOURCE_LOCALE : locale,
    messages: { text: message },
  });
  return translate('text', params);
}

/** Menerjemahkan nilai satu objek, misalnya { email: 'Wajib diisi.' } */
export const translateValues = <T extends Record<string, unknown>>(values: T) =>
  Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      typeof value === 'string' ? __(value) : value,
    ]),
  ) as T;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/** Jawaban JSON { message, errors } ikut diterjemahkan, termasuk dari exception. */
export function translateJson(_: Request, res: Response, next: NextFunction) {
  const json = res.json.bind(res);
  res.json = (body: unknown) => {
    if (!isRecord(body)) return json(body);
    const { message, errors } = body;
    return json({
      ...body,
      ...(typeof message === 'string' && { message: __(message) }),
      ...(isRecord(errors) && {
        errors: translateValues(errors),
      }),
    });
  };
  next();
}
