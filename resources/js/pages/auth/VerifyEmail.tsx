import { useForm, usePage } from '@inertiajs/react';
import type { SubmitEvent } from 'react';
import { useTranslations } from 'use-intl';
import Link from '@/components/Link';
import Button, { buttonClass } from '@/components/Button';
import LogoutButton from '@/components/LogoutButton';
import GuestLayout from '@/layouts/GuestLayout';

export default function VerifyEmail() {
  const t = useTranslations('VerifyEmail');
  const { auth, errors } = usePage().props;
  const form = useForm({});

  function submit(event: SubmitEvent) {
    event.preventDefault();
    form.post('/verify-email');
  }

  return (
    <GuestLayout
      title={t('title')}
      description={t('description', { email: auth.user?.email ?? '' })}
      footer={
        <>
          {t('wrongEmail')}{' '}
          <Link
            href="/profile"
            className="font-semibold text-secondary underline-offset-4 hover:underline"
          >
            {t('changeEmail')}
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
          {t('resend')}
        </Button>
        <LogoutButton className={`${buttonClass('outline')} w-full`} />
      </form>
    </GuestLayout>
  );
}
