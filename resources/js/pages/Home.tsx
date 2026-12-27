import { Head, usePage } from '@inertiajs/react';
import { useTranslations } from 'use-intl';
import { buttonClass } from '@/components/Button';
import Link from '@/components/Link';
import LocaleSwitcher from '@/components/LocaleSwitcher';
import ThemeToggle from '@/components/ThemeToggle';
import Orbit from '@/components/Orbit';

const STEPS = [
  {
    key: 'route',
    file: 'src/routes/web.ts',
    code: `Route.get('/tentang', () => {
  return view('tentang', { tahun: 2026 });
});`,
  },
  {
    key: 'page',
    file: 'resources/js/pages/Tentang.tsx',
    code: `export default function Tentang({ tahun }: { tahun: number }) {
  return <h1>Tentang kami, {tahun}</h1>;
}`,
  },
  {
    key: 'controller',
    file: 'src/modules/produk/produk.controller.ts',
    code: `// di src/routes/web.ts
Route.get('/produk', [ProdukController, 'index']).name('produk.index');

// di controller
@Controller()
export class ProdukController {
  constructor(private readonly produk: ProdukService) {}

  async index() {
    return view('produk', { daftar: await this.produk.semua() });
  }
}`,
  },
  {
    key: 'protect',
    file: 'src/routes/web.ts',
    code: `Route.middleware(['auth', 'verified']).group(() => {
  Route.get('/produk', [ProdukController, 'index']);
  Route.post('/produk', [ProdukController, 'store']);
});`,
  },
  {
    key: 'language',
    file: 'lang/id.json',
    code: `{ "Produk": { "judul": "Daftar produk" } }

// di halaman React
const t = useTranslations('Produk');
<h1>{t('judul')}</h1>

// di controller atau service
return back().with('status', 'Produk disimpan.');`,
  },
  {
    key: 'database',
    file: 'terminal',
    code: `pnpm db:generate produk
# edit src/database/migration/produk.ts
pnpm db:migrate`,
  },
  {
    key: 'color',
    file: 'resources/css/app.css',
    code: `:root {
  --primary: #d00a3a;
  --secondary: #0a66b5;
}`,
  },
  {
    key: 'auth',
    file: '.env',
    code: `SESSION_DRIVER=database
LOGIN_MAX_ATTEMPTS=3
LOGIN_LOCKOUT=1m
IP_MAX_ATTEMPTS=20
GOOGLE_CLIENT_ID=...`,
  },
] as const;

export default function Home() {
  const t = useTranslations('Home');
  const c = useTranslations('Common');
  const menu = useTranslations('Menu');
  const { appName, auth } = usePage().props;

  return (
    <>
      <Head title={t('title')}>
        <meta
          head-key="description"
          name="description"
          content={t('metaDescription', { appName })}
        />
      </Head>

      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <span className="font-display text-sm font-semibold">{appName}</span>
        <nav className="flex items-center gap-2">
          <ThemeToggle />
          <LocaleSwitcher />
          {auth.user ? (
            <Link href="/dashboard" className={buttonClass('secondary')}>
              {menu('dashboard')}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="flex min-h-11 items-center px-3 text-sm font-semibold hover:text-primary"
              >
                {c('login')}
              </Link>
              <Link href="/register" className={buttonClass()}>
                {c('register')}
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-6 overflow-hidden px-5 pt-4 pb-16 md:grid-cols-2">
          <div className="max-md:order-2">
            <h1 className="text-4xl leading-tight font-extrabold sm:text-5xl">
              {t.rich('heading', {
                appName,
                name: (text) => <span className="text-primary">{text}</span>,
              })}
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              {t.rich('intro', {
                file: (text) => (
                  <code className="font-mono text-base text-secondary">
                    {text}
                  </code>
                ),
              })}
            </p>
            <a href="#mulai" className={`${buttonClass('outline')} mt-8`}>
              {t('seeSteps')}
            </a>
          </div>
          <Orbit className="mx-auto w-full max-w-md max-md:order-1 max-md:max-w-72" />
        </section>

        <section id="mulai" className="border-t border-border bg-card">
          <ol className="mx-auto max-w-6xl px-5">
            {STEPS.map((step, index) => (
              <li
                key={step.key}
                className="grid gap-x-10 gap-y-5 border-b border-border py-10 last:border-0 md:grid-cols-[3rem_minmax(0,2fr)_minmax(0,3fr)]"
              >
                <span className="font-display text-2xl font-bold text-primary tabular-nums">
                  {index + 1}
                </span>
                <div>
                  <h2 className="text-xl font-semibold">
                    {t(`steps.${step.key}.title`)}
                  </h2>
                  <p className="mt-2 max-w-sm text-muted-foreground">
                    {t(`steps.${step.key}.text`)}
                  </p>
                </div>
                <figure className="feather min-w-0 overflow-hidden border border-border bg-background">
                  <figcaption className="border-b border-border px-5 py-2.5 font-mono text-xs break-all text-secondary">
                    {step.file}
                  </figcaption>
                  <pre className="overflow-x-auto px-5 py-4 font-mono text-sm leading-relaxed">
                    <code>{step.code}</code>
                  </pre>
                </figure>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
