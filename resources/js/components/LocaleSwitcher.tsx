import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'use-intl';
import { useLocale } from '@/lib/i18n';
import Flag from './Flag';

const YEAR = 365 * 24 * 60 * 60;

/** Pilihan bahasa [bendera] ID. Isinya mengikuti APP_LOCALES di .env. */
export default function LocaleSwitcher({ className = '' }) {
  const t = useTranslations('Common');
  const { current, all, path, localize } = useLocale();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (all.length < 2) return null;

  return (
    <div ref={box} className={`relative ${className}`}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-label={`${t('language')}: ${current.toUpperCase()}`}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 cursor-pointer items-center gap-2 px-2 text-sm font-semibold hover:text-primary"
      >
        <Flag code={current} />
        {current.toUpperCase()}
        <svg
          viewBox="0 0 12 12"
          className={`size-3 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
        </svg>
      </button>
      {open && (
        <ul className="feather-sm absolute right-0 z-10 mt-1 min-w-44 overflow-hidden border border-border bg-card py-1 text-sm shadow-lg">
          {all.map(({ code, name }) => (
            <li key={code}>
              {/* <a> biasa: halaman dimuat ulang penuh dalam bahasa barunya */}
              <a
                href={localize(path, code)}
                hrefLang={code}
                lang={code}
                aria-current={code === current ? 'true' : undefined}
                onClick={() => {
                  document.cookie = `locale=${code}; path=/; max-age=${YEAR}; samesite=lax`;
                }}
                className="flex min-h-11 items-center gap-3 px-4 hover:bg-muted aria-[current]:font-semibold aria-[current]:text-primary"
              >
                <Flag code={code} />
                <span className="flex-1">{name}</span>
                <span className="text-xs text-muted-foreground">
                  {code.toUpperCase()}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
