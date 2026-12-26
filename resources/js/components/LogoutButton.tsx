import { Link, router } from '@inertiajs/react';

/** Setelah keluar, riwayat dihapus supaya tombol Back tidak membuka halaman lama */
export default function LogoutButton({ className }: { className?: string }) {
  return (
    <Link
      href="/logout"
      method="post"
      as="button"
      className={className}
      onSuccess={() => router.clearHistory()}
    >
      Keluar
    </Link>
  );
}
