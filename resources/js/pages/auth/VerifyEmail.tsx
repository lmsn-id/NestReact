import { Link, useForm, usePage } from '@inertiajs/react';
import type { SubmitEvent } from 'react';
import Button, { buttonClass } from '@/components/Button';
import LogoutButton from '@/components/LogoutButton';
import GuestLayout from '@/layouts/GuestLayout';

export default function VerifyEmail() {
  const { auth, errors } = usePage().props;
  const form = useForm({});

  function submit(event: SubmitEvent) {
    event.preventDefault();
    form.post('/verify-email');
  }

  return (
    <GuestLayout
      title="Periksa email Anda"
      description={`Buka link verifikasi yang kami kirim ke ${auth.user?.email ?? 'email Anda'}. Belum ada? Periksa folder spam atau kirim ulang.`}
      footer={
        <>
          Salah tulis email?{' '}
          <Link
            href="/profile"
            className="font-semibold text-secondary underline-offset-4 hover:underline"
          >
            Ganti di profil
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        {errors.email && (
          <p role="alert" className="text-sm text-danger">
            {errors.email}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={form.processing}>
          Kirim ulang link
        </Button>
        <LogoutButton className={`${buttonClass('outline')} w-full`} />
      </form>
    </GuestLayout>
  );
}
