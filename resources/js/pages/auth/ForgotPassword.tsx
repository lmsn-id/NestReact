import { Link, useForm } from '@inertiajs/react';
import type { SubmitEvent } from 'react';
import Button from '@/components/Button';
import Field from '@/components/Field';
import GuestLayout from '@/layouts/GuestLayout';

export default function ForgotPassword() {
  const form = useForm({ email: '' });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    form.post('/forgot-password');
  }

  return (
    <GuestLayout
      title="Lupa password"
      description="Tulis email akun Anda, kami kirim link untuk membuat password baru."
      footer={
        <Link
          href="/login"
          className="font-semibold text-secondary underline-offset-4 hover:underline"
        >
          Kembali ke halaman masuk
        </Link>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field
          label="Email"
          type="email"
          name="email"
          autoComplete="username"
          autoFocus
          required
          value={form.data.email}
          onChange={(e) => form.setData('email', e.target.value)}
          error={form.errors.email}
        />
        <Button type="submit" className="w-full" disabled={form.processing}>
          Kirim link reset
        </Button>
      </form>
    </GuestLayout>
  );
}
