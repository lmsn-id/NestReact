import { router } from '@inertiajs/react';
import { useTranslations } from 'use-intl';
import Link from './Link';

/** Setelah keluar, riwayat dihapus supaya tombol Back tidak membuka halaman lama */
export default function LogoutButton({ className }: { className?: string }) {
  const t = useTranslations('Common');
  return (
    <Link
      href="/logout"
      method="post"
      as="button"
      className={className}
      onSuccess={() => router.clearHistory()}
    >
      {t('logout')}
    </Link>
  );
}
