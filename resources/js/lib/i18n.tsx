import { usePage } from '@inertiajs/react';
import type { ReactElement } from 'react';
import { type AbstractIntlMessages, IntlProvider } from 'use-intl';

const SOURCE = 'id';
/** Untuk useFormatter(); server dan browser harus memakai zona yang sama. */
const TIME_ZONE = 'Asia/Jakarta';
const files = import.meta.glob<AbstractIntlMessages>('/lang/*.json', {
  import: 'default',
});

/** Teks yang belum diterjemahkan tetap tampil dalam bahasa Indonesia. */
function merge(
  base: AbstractIntlMessages,
  extra: AbstractIntlMessages,
): AbstractIntlMessages {
  const result = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    const old = result[key];
    result[key] =
      typeof old === 'object' && typeof value === 'object'
        ? merge(old, value)
        : value;
  }
  return result;
}

/** Hanya bahasa yang dipakai yang diunduh browser. */
export async function loadMessages(locale: string) {
  const load = (code: string) => files[`/lang/${code}.json`]?.() ?? {};
  const [base, extra] = await Promise.all([load(SOURCE), load(locale)]);
  return merge(base, extra);
}

export const withMessages =
  (locale: string, messages: AbstractIntlMessages) => (app: ReactElement) => (
    <IntlProvider locale={locale} messages={messages} timeZone={TIME_ZONE}>
      {app}
    </IntlProvider>
  );

/** '/en/profile' -> '/profile' */
export function stripLocale(url: string, codes: string[]) {
  const [, first, rest] = /^\/([^/?#]*)(.*)$/s.exec(url) ?? [];
  if (!codes.includes(first)) return url;
  return rest.startsWith('/') ? rest : `/${rest}`;
}

/** Alamat dalam bahasa yang sedang dipakai: localize('/login') -> '/en/login' */
export function useLocale() {
  const { url, props } = usePage();
  const { current, default: fallback, all } = props.locale;
  const codes = all.map(({ code }) => code);
  const path = stripLocale(url, codes);

  const localize = (href: string, locale = current) => {
    const local = href.startsWith('/') && !href.startsWith('//');
    if (!local || locale === fallback) return href;
    if (stripLocale(href, codes) !== href) return href;
    return `/${locale}${href === '/' ? '' : href.replace(/^\/(?=[?#])/, '')}`;
  };
  return { current, all, path, localize };
}
