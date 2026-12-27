import { Head, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { useTranslations } from 'use-intl';
import Link from '@/components/Link';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import LogoutButton from '@/components/LogoutButton';
import Status from '@/components/Status';
import ThemeToggle from '@/components/ThemeToggle';
import { useLocale } from '@/lib/i18n';

const MENU = [
  { href: '/dashboard', label: 'dashboard' },
  { href: '/profile', label: 'profile' },
] as const;

/** Kerangka halaman setelah login */
export default function AppLayout({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const t = useTranslations('Menu');
  const { appName } = usePage().props;
  const { path } = useLocale();

  return (
    <div className="min-h-svh">
      <Head title={title} />
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-5 py-2">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-display text-sm font-semibold"
          >
            <img src="/logo.webp" alt="" className="h-8 w-auto" />
            <span className="max-sm:sr-only">{appName}</span>
          </Link>
          <nav className="flex gap-1 text-sm">
            {MENU.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={path.startsWith(href) ? 'page' : undefined}
                className="flex min-h-11 items-center border-b-2 border-transparent px-3 text-muted-foreground hover:text-foreground aria-[current]:border-primary aria-[current]:font-semibold aria-[current]:text-foreground"
              >
                {t(label)}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center">
            <ThemeToggle />
            <LocaleSwitcher />
            <LogoutButton className="min-h-11 cursor-pointer px-2 text-sm font-medium text-muted-foreground hover:text-primary" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10">
        <Status />
        {children}
      </main>
    </div>
  );
}
