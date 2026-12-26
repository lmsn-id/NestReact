import { router, usePage } from '@inertiajs/react';
import Button from '@/components/Button';
import AppLayout from '@/layouts/AppLayout';
import { deviceName, formatDate, formatDuration } from '@/lib/format';

interface DashboardProps {
  session: {
    driver: 'database' | 'jwt' | 'redis';
    ttl: number;
    createdAt: string;
    expiresAt: string;
  };
  limit: { max: number; lockout: number; store: string };
  devices:
    | {
        id: string;
        ip: string | null;
        userAgent: string | null;
        lastUsedAt: string;
        current: boolean;
      }[]
    | null;
}

const DRIVERS = {
  database:
    'Session dibaca dari tabel setiap permintaan. Logout langsung berlaku.',
  jwt: 'User dibaca dari token di cookie, tanpa database. Signature diperbarui setiap halaman dibuka.',
  redis:
    'Session dibaca dari Redis setiap permintaan. Logout langsung berlaku.',
};

export default function Dashboard({ session, limit, devices }: DashboardProps) {
  const { user } = usePage().props.auth;
  const facts = [
    ['Masuk sejak', formatDate(session.createdAt)],
    ['Berakhir', formatDate(session.expiresAt)],
    ['Umur session', formatDuration(session.ttl)],
    ['Disimpan di', session.driver === 'jwt' ? 'cookie' : session.driver],
    [
      'Batas login',
      `${limit.max} kali gagal, kunci ${formatDuration(limit.lockout)}`,
    ],
    ['Hitungan batas di', limit.store],
  ];

  return (
    <AppLayout title="Dashboard">
      <h1 className="text-3xl font-bold">Halo, {user?.name}</h1>
      <p className="mt-2 text-muted-foreground">
        Anda sudah masuk sebagai {user?.email}.
      </p>

      <section className="feather mt-8 grid overflow-hidden border border-border bg-card md:grid-cols-[2fr_3fr]">
        <div className="border-border bg-muted p-6 max-md:border-b md:border-r">
          <h2 className="text-lg font-semibold">Session ini</h2>
          <code className="mt-4 block font-mono text-sm break-all text-secondary">
            SESSION_DRIVER={session.driver}
          </code>
          <p className="mt-3 text-sm text-muted-foreground">
            {DRIVERS[session.driver]}
          </p>
        </div>
        <dl className="divide-y divide-border px-6 py-2 text-sm">
          {facts.map(([label, value]) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-x-6 py-3"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {devices && (
        <section className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Perangkat yang masuk</h2>
            {devices.length > 1 && (
              <Button
                variant="outline"
                onClick={() =>
                  router.delete('/dashboard/sessions', { preserveScroll: true })
                }
              >
                Keluarkan yang lain
              </Button>
            )}
          </div>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {devices.map((device) => (
              <li
                key={device.id}
                className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{deviceName(device.userAgent)}</p>
                  <p className="text-sm text-muted-foreground">
                    {device.ip ?? 'IP tidak diketahui'}, diperbarui{' '}
                    {formatDate(device.lastUsedAt)}
                  </p>
                </div>
                {device.current ? (
                  <span className="text-sm font-semibold text-success">
                    Perangkat ini
                  </span>
                ) : (
                  <Button
                    variant="danger"
                    aria-label={`Keluarkan ${deviceName(device.userAgent)}`}
                    onClick={() =>
                      router.delete(`/dashboard/sessions/${device.id}`, {
                        preserveScroll: true,
                      })
                    }
                  >
                    Keluarkan
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </AppLayout>
  );
}
