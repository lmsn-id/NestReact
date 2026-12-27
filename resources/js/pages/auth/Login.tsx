import { Link, useForm } from '@inertiajs/react';
import type { SubmitEvent } from 'react';
import Button from '@/components/Button';
import Field from '@/components/Field';
import SocialLogin from '@/components/SocialLogin';
import GuestLayout from '@/layouts/GuestLayout';
import { useLockout } from '@/lib/useLockout';

export default function Login({ oauthError }: { oauthError: string | null }) {
  const form = useForm({ email: '', password: '', remember: false });
  const lockout = useLockout();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    form.post('/login', { onFinish: () => form.reset('password') });
  }
  return (
    <GuestLayout
      title="Masuk"
      description="Lanjutkan ke dashboard Anda."
      footer={
        <>
          Belum punya akun?{' '}
          <Link
            href="/register"
            className="font-semibold text-secondary underline-offset-4 hover:underline"
          >
            Daftar
          </Link>
        </>
      }
    >
      {oauthError && (
        <p role="alert" className="mb-5 text-sm text-danger">
          {oauthError}
        </p>
      )}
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
          error={lockout ? undefined : form.errors.email}
        />
        <Field
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          showPassword
          required
          value={form.data.password}
          onChange={(e) => form.setData('password', e.target.value)}
          error={form.errors.password}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <label className="flex min-h-11 items-center gap-2.5">
            <input
              type="checkbox"
              name="remember"
              className="size-4 accent-primary"
              checked={form.data.remember}
              onChange={(e) => form.setData('remember', e.target.checked)}
            />
            Ingat saya
          </label>
          <Link
            href="/forgot-password"
            className="font-medium text-secondary underline-offset-4 hover:underline"
          >
            Lupa password?
          </Link>
        </div>
        {lockout > 0 && (
          <p role="alert" className="text-sm text-danger">
            Terlalu banyak percobaan gagal. Login dikunci sementara.
          </p>
        )}
        <Button
          type="submit"
          className="w-full tabular-nums"
          disabled={form.processing || lockout > 0}
        >
          {lockout > 0 ? `Coba lagi dalam ${lockout} detik` : 'Masuk'}
        </Button>
      </form>
      <SocialLogin />
    </GuestLayout>
  );
}
