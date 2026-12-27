import { useForm, usePage } from '@inertiajs/react';
import type { SubmitEvent } from 'react';
import { useTranslations } from 'use-intl';
import Link from '@/components/Link';
import Button from '@/components/Button';
import Field from '@/components/Field';
import SocialLogin from '@/components/SocialLogin';
import GuestLayout from '@/layouts/GuestLayout';

export default function Register() {
  const t = useTranslations('Register');
  const c = useTranslations('Common');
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
      title={t('title')}
      description={t('description')}
      footer={
        <>
          {t('hasAccount')}{' '}
          <Link
            href="/login"
            className="font-semibold text-secondary underline-offset-4 hover:underline"
          >
            {c('login')}
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field
          label={c('name')}
          name="name"
          autoComplete="name"
          autoFocus
          required
          value={form.data.name}
          onChange={(e) => form.setData('name', e.target.value)}
          error={form.errors.name}
        />
        <Field
          label={c('email')}
          type="email"
          name="email"
          autoComplete="username"
          required
          value={form.data.email}
          onChange={(e) => form.setData('email', e.target.value)}
          error={form.errors.email}
        />
        <Field
          label={c('password')}
          type="password"
          name="password"
          autoComplete="new-password"
          required
          showPassword
          hint={c('minPassword', { min: minPassword })}
          value={form.data.password}
          onChange={(e) => form.setData('password', e.target.value)}
          error={form.errors.password}
        />
        <Field
          label={t('repeatPassword')}
          type="password"
          name="passwordConfirmation"
          autoComplete="new-password"
          required
          value={form.data.passwordConfirmation}
          onChange={(e) => form.setData('passwordConfirmation', e.target.value)}
          error={form.errors.passwordConfirmation}
        />
        <Button type="submit" className="w-full" disabled={form.processing}>
          {t('title')}
        </Button>
      </form>
      <SocialLogin />
    </GuestLayout>
  );
}
