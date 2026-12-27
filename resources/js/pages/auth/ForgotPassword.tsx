import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useTranslations } from 'use-intl';
import Link from '@/components/Link';
import Button from '@/components/Button';
import Field from '@/components/Field';
import GuestLayout from '@/layouts/GuestLayout';

export default function ForgotPassword() {
  const t = useTranslations('ForgotPassword');
  const c = useTranslations('Common');
  const form = useForm({ email: '' });

  function submit(event: FormEvent) {
    event.preventDefault();
    form.post('/forgot-password');
  }

  return (
    <GuestLayout
      title={t('title')}
      description={t('description')}
      footer={
        <Link
          href="/login"
          className="font-semibold text-secondary underline-offset-4 hover:underline"
        >
          {t('back')}
        </Link>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field
          label={c('email')}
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
          {t('submit')}
        </Button>
      </form>
    </GuestLayout>
  );
}
