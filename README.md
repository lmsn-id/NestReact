# Lazer Multifunction

NestJS 12, Inertia, React 19, Tailwind 4, Drizzle (MySQL), Better Auth.

## Menjalankan

```bash
pnpm install
cp .env.example .env      # lewati kalau sudah punya .env, lalu isi DB_*
pnpm key:generate         # membuat AUTH_SECRET
pnpm db:migrate
pnpm dev                  # http://localhost:3000
```

Butuh Node.js 24 atau lebih baru.

Dengan `MAIL_DRIVER=log`, email (link verifikasi dan reset) tampil di terminal.

## Di mana mengubah apa

| Ingin mengubah | Buka |
| --- | --- |
| Warna terang dan gelap | `resources/css/app.css` |
| **Route (alamat halaman)** | `src/routes/web.ts` |
| Halaman | `resources/js/pages` |
| Kerangka halaman | `resources/js/layouts` |
| Controller dan logika | `src/modules/<fitur>` |
| Nama middleware | `src/bootstrap/middleware.ts` |
| Tabel | `src/database/migration`, lalu `pnpm db:migrate` |
| Arti setiap pengaturan `.env` | `src/config` |
| Isi email | `src/modules/auth/auth.mailer.ts` |

## Alias import

- `~/` = `src/` (server), contoh `~/config/env.js`
- `@/` = `resources/js/` (React), contoh `@/components/Button`

Di folder `src/database/migration` tetap pakai `./`, karena dibaca drizzle-kit.

## Route

Ditulis di `src/routes/web.ts` dengan gaya `routes/web.php` Laravel:

```ts
Route.get('/', () => {
  return view('home'); // resources/js/pages/Home.tsx
});
```

Semua bentuk yang didukung dan bedanya dengan Laravel: `src/routes/README.md`.
`pnpm route:list` menampilkan daftarnya. Halaman login, daftar, reset password, dan
verifikasi email sengaja tidak ada di sana; semuanya di `src/modules/auth`.

## Bahasa

Tulis bahasa Indonesia saja. Selama `pnpm dev` menyala, bahasa lain di `APP_LOCALES`
dibuat otomatis setiap kali teks berubah. Tanpa `pnpm dev`: `pnpm i18n`.

| Teks | Ditulis di | Hasilnya |
| --- | --- | --- |
| Halaman React | `lang/id.json`, dipanggil `useTranslations()` | `lang/en.json` |
| Pesan NestJS | langsung di kode | `lang/server/en.json` |

```tsx
const t = useTranslations('Produk');
<h1>{t('judul')}</h1>
```

Pesan NestJS yang dikenali sendiri: `message:` di DTO, `.with('status', '...')`,
`.withErrors({ ... })`, `abort(403, '...')`, dan `new NotFoundException('...')`. Di tempat
lain, atau kalau ada nilai yang berubah, pakai `__()` seperti di Laravel:

```ts
import { __ } from '~/support/route/index.js';
__('Stok {nama} tinggal {n}.', { nama, n });
```

Hasil terjemahan boleh diperbaiki langsung di file hasilnya dan tidak akan ditimpa,
selama teks Indonesianya tidak berubah. Simpan folder `lang` di Git: server produksi
tidak menerjemahkan apa pun.

Alamat tiap bahasa otomatis untuk semua route: `/tentang` (bahasa utama) dan
`/en/tentang`. Pakai `<Link>` dari `@/components/Link` supaya bahasanya terjaga.
Pilihan bahasa: `components/LocaleSwitcher.tsx`, benderanya di `components/Flag.tsx`.

## SEO

- Halaman untuk pengunjung yang belum login dikirim sudah berisi teks (SSR), aktif
  sendiri setelah `pnpm build`. Saat `pnpm dev` SSR mati.
- `canonical` dan `hreflang` dibuat otomatis di setiap halaman.
- `/sitemap.xml` berisi semua route GET tanpa middleware dan tanpa `{parameter}`.
- Judul dan deskripsi: `<Head title={t('title')}>`, contohnya di `pages/Home.tsx`.

## Controller dan service

Controller hanya menerima permintaan, memanggil service, lalu mengembalikan `view()`
atau `redirect()`. Semua logika ada di
`*.service.ts`. Keduanya otomatis dikenali dari `web.ts`,
tanpa file module dan tanpa mengubah `src/app.module.ts`. Module hanya dibutuhkan untuk
service yang memakai `onModuleInit` atau sejenisnya. Kalau service butuh cookie atau session, teruskan `@Http()`.

## Struktur auth

```
src/modules/auth/
  auth.module.ts           merangkai semuanya
  better-auth.factory.ts   pengaturan Better Auth
  controllers/             route, hanya memanggil service
  services/                logika login, register, OAuth, reset, verifikasi
  session/                 satu file per SESSION_DRIVER
  hooks/                   batas percobaan dan penandatanganan JWT
  session.middleware.ts    mengisi req.auth di setiap permintaan
  auth.guards.ts           @RequireLogin() @RequireVerified() @GuestOnly()
  auth.actions.ts          penghubung service ke Better Auth
  auth.mailer.ts           email verifikasi dan reset
  auth.cleanup.ts          membuang data kedaluwarsa tiap jam
  dto/
```

## Cara menyimpan session

| `SESSION_DRIVER` | Cara kerja | Mengeluarkan perangkat lain |
| --- | --- | --- |
| `database` | tabel `session` dibaca tiap permintaan | bisa, langsung |
| `redis` | sama, di Redis | bisa, langsung |
| `jwt` | satu token terenkripsi di cookie | tidak bisa |

Mode `jwt` mengikuti Auth.js v5:

- Tidak ada refresh token dan tidak ada session di database.
- Database dibaca saat login. Setelah itu user dibaca dari token. Pengecualian:
  selama email belum terverifikasi, status verifikasinya dicek ke database.
- Setiap session dibaca, token ditandatangani ulang dan `JWT_MAX_AGE` dihitung
  dari awal. Yang tidak membuka aplikasi selama itu harus masuk lagi.
- Token yang sudah keluar tetap sah sampai habis, termasuk setelah logout, ganti
  password, atau akun dihapus. Mengganti `AUTH_SECRET` membatalkan semuanya.

Menambah cara baru: buat satu file di `session/`, daftarkan di
`session/session.strategy.ts`, tambahkan namanya di `src/config/auth.config.ts`.

## Login Google dan GitHub

Isi `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` atau pasangan `GITHUB_*` di `.env`,
lalu jalankan ulang server. Tombolnya muncul sendiri (`components/SocialLogin.tsx`).

| Provider | Tempat membuat | Alamat callback |
| --- | --- | --- |
| Google | console.cloud.google.com, APIs & Services, Credentials | `APP_URL/api/auth/callback/google` |
| GitHub | github.com/settings/developers, OAuth Apps | `APP_URL/api/auth/callback/github` |

Email yang sama dengan akun password otomatis digabung, asalkan email akun itu
sudah diverifikasi.

## Release otomatis

`.github/workflows/release.yml` membuat `release.zip` dengan Node.js 24:

- `git push` ke `main` atau `master`: release bernama `latest` diganti isinya.
- `git tag v1 && git push origin v1`: release tetap bernama `v1`.

Memasang `release.zip` di server:

```bash
unzip release.zip
pnpm install --prod --frozen-lockfile
cp .env.example .env      # isi DB_*, APP_URL, dan lainnya
pnpm key:generate
pnpm db:deploy
NODE_ENV=production pnpm start:prod
```

## Tes

```bash
pnpm test             # cepat, tanpa database
pnpm test:e2e:setup   # sekali saja: membuat database lazer_test
pnpm test:e2e         # daftar, login, reset, profil, route
```

`release.yml` menjalankan keduanya. Kalau ada yang gagal, release tidak dibuat.

## Batas percobaan

| Pengaturan | Membatasi |
| --- | --- |
| `LOGIN_MAX_ATTEMPTS` | password salah per email + IP |
| `EMAIL_MAX_ATTEMPTS` | kirim email per email + IP, dan pendaftaran per IP |
| `IP_MAX_ATTEMPTS` | login per IP lintas email; kirim email per IP dan per email |

## Sebelum online

- `APP_URL` memakai `https://` supaya cookie otomatis `Secure`.
- Di belakang nginx atau Cloudflare, isi `TRUST_PROXY` dengan jumlah proxy.
  Kalau salah, semua pengunjung dianggap satu IP.
- Situs luar baru (font, gambar, API) harus ditambahkan di
  `src/common/http/security-headers.ts`, kalau tidak browser memblokirnya.
- `MAIL_DRIVER=smtp`. Dengan `log`, link reset tertulis di log server.
