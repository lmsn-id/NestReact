import { Head, Link, usePage } from '@inertiajs/react';
import { buttonClass } from '@/components/Button';
import Orbit from '@/components/Orbit';

const STEPS = [
  {
    title: 'Buat route',
    text: 'Semua alamat halaman ditulis di satu file, seperti routes/web.php di Laravel. Tambahkan route baru di bawah yang sudah ada.',
    file: 'src/routes/web.ts',
    code: `Route.get('/tentang', () => {
  return view('tentang', { tahun: 2026 });
});`,
  },
  {
    title: 'Buat halamannya',
    text: "view('tentang') membuka file ini. Data dari route diterima sebagai props. Untuk folder, pakai titik: view('admin.users') membuka admin/Users.tsx.",
    file: 'resources/js/pages/Tentang.tsx',
    code: `export default function Tentang({ tahun }: { tahun: number }) {
  return <h1>Tentang kami, {tahun}</h1>;
}`,
  },
  {
    title: 'Pakai controller',
    text: 'Kalau halaman butuh data atau logika, arahkan route ke controller. Controller memanggil service, lalu mengembalikan view(). Keduanya otomatis dikenali, tidak perlu didaftarkan di tempat lain.',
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
    title: 'Lindungi halaman',
    text: 'Bungkus route dengan middleware. Pengunjung yang belum masuk dibawa ke halaman login, lalu kembali lagi.',
    file: 'src/routes/web.ts',
    code: `Route.middleware(['auth', 'verified']).group(() => {
  Route.get('/produk', [ProdukController, 'index']);
  Route.post('/produk', [ProdukController, 'store']);
});`,
  },
  {
    title: 'Hubungkan database',
    text: 'Isi koneksi MySQL di .env. Buat file tabel, tambah kolomnya, lalu terapkan ke database.',
    file: 'terminal',
    code: `pnpm db:generate produk
# edit src/database/migration/produk.ts
pnpm db:migrate`,
  },
  {
    title: 'Ganti warna',
    text: 'Semua warna ada di satu tempat, terpisah untuk mode terang dan gelap. Panggil dengan bg-primary, text-secondary, dan seterusnya.',
    file: 'resources/css/app.css',
    code: `:root {
  --primary: #d00a3a;
  --secondary: #0a66b5;
}`,
  },
  {
    title: 'Atur login',
    text: 'Cara menyimpan session, batas percobaan, Redis, email, dan login Google atau GitHub semuanya diatur dari .env.',
    file: '.env',
    code: `SESSION_DRIVER=database
LOGIN_MAX_ATTEMPTS=3
LOGIN_LOCKOUT=1m
IP_MAX_ATTEMPTS=20
GOOGLE_CLIENT_ID=...`,
  },
];

export default function Home() {
  const { appName, auth } = usePage().props;

  return (
    <>
      <Head title="Selamat datang">
        <meta
          head-key="description"
          name="description"
          content={`Halaman awal ${appName}`}
        />
      </Head>

      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <span className="font-display text-sm font-semibold">{appName}</span>
        <nav className="flex items-center gap-2">
          {auth.user ? (
            <Link href="/dashboard" className={buttonClass('secondary')}>
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="flex min-h-11 items-center px-3 text-sm font-semibold hover:text-primary"
              >
                Masuk
              </Link>
              <Link href="/register" className={buttonClass()}>
                Daftar
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-6 overflow-hidden px-5 pt-4 pb-16 md:grid-cols-2">
          <div className="max-md:order-2">
            <h1 className="text-4xl leading-tight font-extrabold sm:text-5xl">
              Selamat datang di <span className="text-primary">{appName}</span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              Aplikasi Anda sudah menyala. Halaman baru dimulai dari{' '}
              <code className="font-mono text-base text-secondary">
                src/routes/web.ts
              </code>
              , dan langkah di bawah menunjukkan sisanya.
            </p>
            <a href="#mulai" className={`${buttonClass('outline')} mt-8`}>
              Cara membuat route
            </a>
          </div>
          <Orbit className="mx-auto w-full max-w-md max-md:order-1 max-md:max-w-72" />
        </section>

        <section id="mulai" className="border-t border-border bg-card">
          <ol className="mx-auto max-w-6xl px-5">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="grid gap-x-10 gap-y-5 border-b border-border py-10 last:border-0 md:grid-cols-[3rem_minmax(0,2fr)_minmax(0,3fr)]"
              >
                <span className="font-display text-2xl font-bold text-primary tabular-nums">
                  {index + 1}
                </span>
                <div>
                  <h2 className="text-xl font-semibold">{step.title}</h2>
                  <p className="mt-2 max-w-sm text-muted-foreground">
                    {step.text}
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
