import { Link, useForm, usePage } from '@inertiajs/react';
import type { SubmitEvent } from 'react';
import Button from '@/components/Button';
import Field from '@/components/Field';
import SocialLogin from '@/components/SocialLogin';
import GuestLayout from '@/layouts/GuestLayout';

export default function Register() {
  const { minPassword } = usePage().props;
  const form = useForm({
    name: '',
    email: '',
    password: '',
    passwordConfirmation: '',
  });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    form.post('/register', {
      onError: () => form.reset('password', 'passwordConfirmation'),
    });
  }

  return (
    <GuestLayout
      title="Buat akun"
      description="Setelah mendaftar, kami kirim link verifikasi ke email Anda."
      footer={
        <>
          Sudah punya akun?{' '}
          <Link
            href="/login"
            className="font-semibold text-secondary underline-offset-4 hover:underline"
          >
            Masuk
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field
          label="Nama"
          name="name"
          autoComplete="name"
          autoFocus
          required
          value={form.data.name}
          onChange={(e) => form.setData('name', e.target.value)}
          error={form.errors.name}
        />
        <Field
          label="Email"
          type="email"
          name="email"
          autoComplete="username"
          required
          value={form.data.email}
          onChange={(e) => form.setData('email', e.target.value)}
          error={form.errors.email}
        />
        <Field
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          showPassword
          required
          hint={`Minimal ${minPassword} karakter`}
          value={form.data.password}
          onChange={(e) => form.setData('password', e.target.value)}
          error={form.errors.password}
        />
        <Field
          label="Ulangi password"
          type="password"
          name="passwordConfirmation"
          autoComplete="new-password"
          required
          value={form.data.passwordConfirmation}
          onChange={(e) => form.setData('passwordConfirmation', e.target.value)}
          error={form.errors.passwordConfirmation}
        />
        <Button type="submit" className="w-full" disabled={form.processing}>
          Buat akun
        </Button>
      </form>
      <SocialLogin />
    </GuestLayout>
  );
}
