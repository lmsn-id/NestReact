import { useLocale, useTranslations } from 'use-intl';

const UNITS = [
  [86400, 'days'],
  [3600, 'hours'],
  [60, 'minutes'],
] as const;

const BROWSERS = [
  [/Edg\//, 'Edge'],
  [/Firefox\//, 'Firefox'],
  [/Chrome\//, 'Chrome'],
  [/Safari\//, 'Safari'],
] as const;
const SYSTEMS = [
  [/Android/, 'Android'],
  [/iPhone|iPad/, 'iOS'],
  [/Windows/, 'Windows'],
  [/Mac OS/, 'macOS'],
  [/Linux/, 'Linux'],
] as const;

/** Tanggal, durasi, dan nama perangkat dalam bahasa yang sedang dipakai */
export function useFormat() {
  const t = useTranslations('Format');
  const locale = useLocale();

  return {
    /** 604800 -> "7 hari" */
    duration(seconds: number) {
      const unit = UNITS.find(
        ([size]) => seconds >= size && seconds % size === 0,
      );
      return unit
        ? t(unit[1], { n: seconds / unit[0] })
        : t('seconds', { n: seconds });
    },
    date: (value: string) =>
      new Date(value).toLocaleString(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    /** Nama singkat perangkat dari user agent */
    device(userAgent: string | null) {
      if (!userAgent) return t('unknownDevice');
      const find = (list: typeof BROWSERS | typeof SYSTEMS) =>
        list.find(([pattern]) => pattern.test(userAgent))?.[1];
      const browser = find(BROWSERS) ?? t('otherBrowser');
      const system = find(SYSTEMS);
      return system ? t('browserOn', { browser, system }) : browser;
    },
  };
}
