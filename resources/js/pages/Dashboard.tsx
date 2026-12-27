import { router, usePage } from '@inertiajs/react';
import { useTranslations } from 'use-intl';
import Button from '@/components/Button';
import AppLayout from '@/layouts/AppLayout';
import { useFormat } from '@/lib/format';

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

export default function Dashboard({ session, limit, devices }: DashboardProps) {
  const t = useTranslations('Dashboard');
  const menu = useTranslations('Menu');
  const format = useFormat();
  const { user } = usePage().props.auth;
  const facts = [
    [t('since'), format.date(session.createdAt)],
    [t('expires'), format.date(session.expiresAt)],
    [t('lifetime'), format.duration(session.ttl)],
    [t('storedIn'), session.driver === 'jwt' ? 'cookie' : session.driver],
    [
      t('loginLimit'),
      t('loginLimitValue', {
        max: limit.max,
        duration: format.duration(limit.lockout),
      }),
    ],
    [t('limitStore'), limit.store],
  ];

  return (
    <AppLayout title={menu('dashboard')}>
      <h1 className="text-3xl font-bold">
        {t('greeting', { name: user?.name ?? '' })}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {t('signedInAs', { email: user?.email ?? '' })}
      </p>

      <section className="feather mt-8 grid overflow-hidden border border-border bg-card md:grid-cols-[2fr_3fr]">
        <div className="border-border bg-muted p-6 max-md:border-b md:border-r">
          <h2 className="text-lg font-semibold">{t('thisSession')}</h2>
          <code className="mt-4 block font-mono text-sm break-all text-secondary">
            SESSION_DRIVER={session.driver}
          </code>
          <p className="mt-3 text-sm text-muted-foreground">
            {t(`drivers.${session.driver}`)}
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
            <h2 className="text-lg font-semibold">{t('devices')}</h2>
            {devices.length > 1 && (
              <Button
                variant="outline"
                onClick={() =>
                  router.delete('/dashboard/sessions', { preserveScroll: true })
                }
              >
                {t('signOutOthers')}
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
                  <p className="font-medium">
                    {format.device(device.userAgent)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t('deviceInfo', {
                      ip: device.ip ?? t('unknownIp'),
                      date: format.date(device.lastUsedAt),
                    })}
                  </p>
                </div>
                {device.current ? (
                  <span className="text-sm font-semibold text-success">
                    {t('thisDevice')}
                  </span>
                ) : (
                  <Button
                    variant="danger"
                    aria-label={t('signOutDevice', {
                      device: format.device(device.userAgent),
                    })}
                    onClick={() =>
                      router.delete(`/dashboard/sessions/${device.id}`, {
                        preserveScroll: true,
                      })
                    }
                  >
                    {t('signOut')}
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
