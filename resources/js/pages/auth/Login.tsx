import { useForm } from '@inertiajs/react';
import type { SubmitEvent } from 'react';
import { useTranslations } from 'use-intl';
import Link from '@/components/Link';
import Button from '@/components/Button';
import Field from '@/components/Field';
import SocialLogin from '@/components/SocialLogin';
import GuestLayout from '@/layouts/GuestLayout';
import { useLockout } from '@/lib/useLockout';

export default function Login({ oauthError }: { oauthError: string | null }) {
  const t = useTranslations('Login');
  const c = useTranslations('Common');
  const form = useForm({ email: '', password: '', remember: false });
  const lockout = useLockout();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    form.post('/login', { onFinish: () => form.reset('password') });
  }

  return (
    <GuestLayout
      title={c('login')}
      description={t('description')}
      footer={
        <>
          {t('noAccount')}{' '}
          <Link
            href="/register"
            className="font-semibold text-secondary underline-offset-4 hover:underline"
          >
            {c('register')}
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
          label={c('email')}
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
          label={c('password')}
          type="password"
          name="password"
          autoComplete="current-password"
          required
          showPassword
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
            {t('remember')}
          </label>
          <Link
            href="/forgot-password"
            className="font-medium text-secondary underline-offset-4 hover:underline"
          >
            {t('forgot')}
          </Link>
        </div>
        {lockout > 0 && (
          <p role="alert" className="text-sm text-danger">
            {t('locked')}
          </p>
        )}
        <Button
          type="submit"
          className="w-full tabular-nums"
          disabled={form.processing || lockout > 0}
        >
          {lockout > 0 ? t('retryIn', { seconds: lockout }) : c('login')}
        </Button>
      </form>
      <SocialLogin />
    </GuestLayout>
  );
}
