import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import LogoutButton from '@/components/LogoutButton';
import Status from '@/components/Status';

const MENU = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/profile', label: 'Profil' },
];

/** Kerangka halaman setelah login */
export default function AppLayout({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { url, props } = usePage();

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
            <span className="max-sm:sr-only">{props.appName}</span>
          </Link>
          <nav className="flex gap-1 text-sm">
            {MENU.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={url.startsWith(href) ? 'page' : undefined}
                className="flex min-h-11 items-center border-b-2 border-transparent px-3 text-muted-foreground hover:text-foreground aria-[current]:border-primary aria-[current]:font-semibold aria-[current]:text-foreground"
              >
                {label}
              </Link>
            ))}
          </nav>
          <LogoutButton className="ml-auto min-h-11 cursor-pointer px-2 text-sm font-medium text-muted-foreground hover:text-primary" />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10">
        <Status />
        {children}
      </main>
    </div>
  );
}
