import { Link as InertiaLink } from '@inertiajs/react';
import type { ComponentProps } from 'react';
import { useLocale } from '@/lib/i18n';

/** <Link> Inertia yang menjaga bahasa: href="/login" menjadi /en/login */
export default function Link({
  href,
  ...props
}: ComponentProps<typeof InertiaLink>) {
  const { localize } = useLocale();
  return (
    <InertiaLink
      href={typeof href === 'string' ? localize(href) : href}
      {...props}
    />
  );
}
