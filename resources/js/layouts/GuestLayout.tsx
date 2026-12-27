import { Head, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Link from '@/components/Link';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import Orbit from '@/components/Orbit';
import Status from '@/components/Status';
import ThemeToggle from '@/components/ThemeToggle';

interface GuestLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Kerangka halaman masuk, daftar, lupa password, dan verifikasi */
export default function GuestLayout({
  title,
  description,
  children,
  footer,
}: GuestLayoutProps) {
  const { appName } = usePage().props;

  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <Head title={title} />

      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-display text-sm font-semibold"
          >
            <img src="/logo.webp" alt="" className="h-9 w-auto" />
            {appName}
          </Link>
          <div className="flex items-center">
            <ThemeToggle />
            <LocaleSwitcher />
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-sm py-10">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-2 mb-8 text-muted-foreground">{description}</p>
          <Status />
          {children}
          {footer && (
            <div className="mt-8 border-t border-border pt-5 text-sm text-muted-foreground">
              {footer}
            </div>
          )}
        </div>
      </main>

      <aside className="hidden place-items-center overflow-hidden border-l border-border bg-muted lg:grid">
        <Orbit className="w-[min(36rem,85%)]" />
      </aside>
    </div>
  );
}
