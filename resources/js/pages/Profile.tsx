import { useForm, usePage } from '@inertiajs/react';
import type { SubmitEvent, ReactNode } from 'react';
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
  const user = usePage().props.auth.user!;
  const form = useForm({ name: user.name, email: user.email });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    form.patch('/profile', { preserveScroll: true });
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <Field
        label="Nama"
        name="name"
        autoComplete="name"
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
        hint={
          user.emailVerified
            ? 'Email baru dipakai setelah link verifikasinya dibuka.'
            : 'Email ini belum diverifikasi.'
        }
        value={form.data.email}
        onChange={(e) => form.setData('email', e.target.value)}
        error={form.errors.email}
      />
      <Button type="submit" disabled={form.processing}>
        Simpan profil
      </Button>
    </form>
  );
}

function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const { minPassword } = usePage().props;
  const form = useForm({
    currentPassword: '',
    password: '',
    passwordConfirmation: '',
  });

  function submit(event: SubmitEvent) {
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
          label="Password saat ini"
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
        label="Password baru"
        type="password"
        name="password"
        autoComplete="new-password"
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
      <Button type="submit" variant="secondary" disabled={form.processing}>
        {hasPassword ? 'Ganti password' : 'Buat password'}
      </Button>
    </form>
  );
}

function DeleteForm({ hasPassword }: { hasPassword: boolean }) {
  const form = useForm({ deletePassword: '' });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!window.confirm('Hapus akun ini selamanya?')) return;
    form.delete('/profile', {
      preserveScroll: true,
      onFinish: () => form.reset(),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {hasPassword ? (
        <Field
          label="Tulis password untuk menghapus akun"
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
        Hapus akun
      </Button>
    </form>
  );
}

interface ProfileProps {
  hasPassword: boolean;
  linked: string[];
}

export default function Profile({ hasPassword, linked }: ProfileProps) {
  return (
    <AppLayout title="Profil">
      <h1 className="mb-8 text-3xl font-bold">Profil</h1>
      <Section
        title="Data akun"
        description={
          linked.length
            ? `Terhubung dengan ${linked.join(' dan ')}.`
            : 'Nama dan email yang dipakai untuk masuk.'
        }
      >
        <ProfileForm />
      </Section>
      <Section
        title="Password"
        description={
          hasPassword
            ? 'Pakai password yang tidak dipakai di tempat lain.'
            : 'Anda masuk lewat akun lain. Buat password kalau ingin masuk dengan email juga.'
        }
      >
        <PasswordForm hasPassword={hasPassword} />
      </Section>
      <Section
        title="Hapus akun"
        description="Semua data akun dihapus dan tidak bisa dikembalikan."
      >
        <DeleteForm hasPassword={hasPassword} />
      </Section>
    </AppLayout>
  );
}
