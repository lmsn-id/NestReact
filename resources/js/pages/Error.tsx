import { useTranslations } from 'use-intl';
import { buttonClass } from '@/components/Button';
import Link from '@/components/Link';
import GuestLayout from '@/layouts/GuestLayout';

const KNOWN = ['403', '404', '429', '500', '503'];

export default function Error({ status }: { status: number }) {
  const t = useTranslations('Error');
  const key = KNOWN.includes(String(status)) ? String(status) : '500';
  return (
    <GuestLayout
      title={t(`${key}.title`)}
      description={`${t(`${key}.text`)} (${status})`}
    >
      <Link href="/" className={buttonClass()}>
        {t('home')}
      </Link>
    </GuestLayout>
  );
}
