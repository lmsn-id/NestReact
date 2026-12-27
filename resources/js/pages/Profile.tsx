import { useForm, usePage } from '@inertiajs/react';
import type { FormEvent, ReactNode } from 'react';
import { useFormatter, useTranslations } from 'use-intl';
import Button from '@/components/Button';
import Field from '@/components/Field';
import AppLayout from '@/layouts/AppLayout';

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-6 border-t border-border py-10 md:grid-cols-[2fr_3fr]">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="max-w-md">{children}</div>
    </section>
  );
}

function ProfileForm() {
  const t = useTranslations('Profile');
  const c = useTranslations('Common');
  const user = usePage().props.auth.user!;
  const form = useForm({ name: user.name, email: user.email });

  function submit(event: FormEvent) {
    event.preventDefault();
    form.patch('/profile', { preserveScroll: true });
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <Field
        label={c('name')}
        name="name"
        autoComplete="name"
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
        hint={user.emailVerified ? t('newEmailHint') : t('unverifiedHint')}
        value={form.data.email}
        onChange={(e) => form.setData('email', e.target.value)}
        error={form.errors.email}
      />
      <Button type="submit" disabled={form.processing}>
        {t('save')}
      </Button>
    </form>
  );
}

function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const t = useTranslations('Profile');
  const c = useTranslations('Common');
  const { minPassword } = usePage().props;
  const form = useForm({
    currentPassword: '',
    password: '',
    passwordConfirmation: '',
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    form.put('/profile/password', {
      preserveScroll: true,
      onFinish: () => form.reset(),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {hasPassword && (
        <Field
          label={t('currentPassword')}
          type="password"
          name="currentPassword"
          autoComplete="current-password"
          required
          value={form.data.currentPassword}
          onChange={(e) => form.setData('currentPassword', e.target.value)}
          error={form.errors.currentPassword}
        />
      )}
      <Field
        label={c('newPassword')}
        type="password"
        name="password"
        autoComplete="new-password"
        required
        hint={c('minPassword', { min: minPassword })}
        value={form.data.password}
        onChange={(e) => form.setData('password', e.target.value)}
        error={form.errors.password}
      />
      <Field
        label={c('repeatNewPassword')}
        type="password"
        name="passwordConfirmation"
        autoComplete="new-password"
        required
        value={form.data.passwordConfirmation}
        onChange={(e) => form.setData('passwordConfirmation', e.target.value)}
        error={form.errors.passwordConfirmation}
      />
      <Button type="submit" variant="secondary" disabled={form.processing}>
        {hasPassword ? t('changePassword') : t('createPassword')}
      </Button>
    </form>
  );
}

function DeleteForm({ hasPassword }: { hasPassword: boolean }) {
  const t = useTranslations('Profile');
  const form = useForm({ deletePassword: '' });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!window.confirm(t('confirmDelete'))) return;
    form.delete('/profile', {
      preserveScroll: true,
      onFinish: () => form.reset(),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {hasPassword ? (
        <Field
          label={t('deletePassword')}
          type="password"
          name="deletePassword"
          autoComplete="current-password"
          required
          value={form.data.deletePassword}
          onChange={(e) => form.setData('deletePassword', e.target.value)}
          error={form.errors.deletePassword}
        />
      ) : (
        form.errors.deletePassword && (
          <p role="alert" className="text-sm text-danger">
            {form.errors.deletePassword}
          </p>
        )
      )}
      <Button type="submit" variant="danger" disabled={form.processing}>
        {t('deleteAccount')}
      </Button>
    </form>
  );
}

interface ProfileProps {
  hasPassword: boolean;
  linked: string[];
}

export default function Profile({ hasPassword, linked }: ProfileProps) {
  const t = useTranslations('Profile');
  const c = useTranslations('Common');
  const menu = useTranslations('Menu');
  const list = useFormatter();
  return (
    <AppLayout title={menu('profile')}>
      <h1 className="mb-8 text-3xl font-bold">{menu('profile')}</h1>
      <Section
        title={t('account')}
        description={
          linked.length
            ? t('linkedWith', { providers: list.list(linked) })
            : t('accountHint')
        }
      >
        <ProfileForm />
      </Section>
      <Section
        title={c('password')}
        description={hasPassword ? t('passwordHint') : t('noPasswordHint')}
      >
        <PasswordForm hasPassword={hasPassword} />
      </Section>
      <Section title={t('deleteAccount')} description={t('deleteHint')}>
        <DeleteForm hasPassword={hasPassword} />
      </Section>
    </AppLayout>
  );
}
