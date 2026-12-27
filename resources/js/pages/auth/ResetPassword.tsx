import { Link, useForm, usePage } from '@inertiajs/react';
import type { SubmitEvent } from 'react';
import Button from '@/components/Button';
import Field from '@/components/Field';
import GuestLayout from '@/layouts/GuestLayout';

export default function ResetPassword({ token }: { token: string }) {
  const { minPassword } = usePage().props;
  const form = useForm({ token, password: '', passwordConfirmation: '' });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    form.post('/reset-password', {
      onError: () => form.reset('password', 'passwordConfirmation'),
    });
  }

  return (
    <GuestLayout
      title="Password baru"
      description="Semua perangkat yang masih masuk akan dikeluarkan."
      footer={
        <Link
          href="/forgot-password"
          className="font-semibold text-secondary underline-offset-4 hover:underline"
        >
          Minta link baru
        </Link>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        {form.errors.token && (
          <p role="alert" className="text-sm text-danger">
            {form.errors.token}
          </p>
        )}
        <Field
          label="Password baru"
          type="password"
          name="password"
          autoComplete="new-password"
          autoFocus
          required
          hint={`Minimal ${minPassword} karakter`}
          value={form.data.password}
          onChange={(e) => form.setData('password', e.target.value)}
          error={form.errors.password}
        />
        <Field
          label="Ulangi password baru"
          type="password"
          name="passwordConfirmation"
          autoComplete="new-password"
          required
          value={form.data.passwordConfirmation}
          onChange={(e) => form.setData('passwordConfirmation', e.target.value)}
          error={form.errors.passwordConfirmation}
        />
        <Button type="submit" className="w-full" disabled={form.processing}>
          Simpan password
        </Button>
      </form>
    </GuestLayout>
  );
}
