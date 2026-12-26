import { Link } from '@inertiajs/react';
import { buttonClass } from '@/components/Button';
import GuestLayout from '@/layouts/GuestLayout';

const MESSAGES: Record<number, [string, string]> = {
  403: ['Tidak diizinkan', 'Akun Anda tidak punya akses ke halaman ini.'],
  404: ['Halaman tidak ada', 'Alamatnya salah atau halamannya sudah dipindah.'],
  429: ['Terlalu sering', 'Tunggu sebentar, lalu muat ulang halaman.'],
  500: ['Server bermasalah', 'Kesalahan ini sudah dicatat. Coba lagi nanti.'],
  503: ['Sedang perawatan', 'Aplikasi akan segera kembali.'],
};

export default function Error({ status }: { status: number }) {
  const [title, description] = MESSAGES[status] ?? MESSAGES[500];
  return (
    <GuestLayout title={title} description={`${description} (${status})`}>
      <Link href="/" className={buttonClass()}>
        Ke halaman awal
      </Link>
    </GuestLayout>
  );
}
