# Menulis route

PHP memakai `Route::get`, TypeScript memakai `Route.get`. Tanda `::`, `->`, dan
`function ()` tidak ada di TypeScript, selebihnya nama dan urutannya sama.

| Laravel | Di sini |
| --- | --- |
| `Route::get('/', function () { return view('home'); });` | `Route.get('/', () => { return view('home'); });` |
| `[UserController::class, 'index']` | `[UserController, 'index']` |
| `['nama' => 'Budi']` | `{ nama: 'Budi' }` |
| `->name('user')->middleware('auth')` | `.name('user').middleware('auth')` |

```ts
import { Route, view, redirect, to_route, back, abort, request, auth, app } from '~/support/route/index.js';
```

## Route dasar

```ts
Route.get('/halo', () => 'Halo dunia');
Route.get('/data', () => ({ ok: true })); // JSON
Route.post('/produk', [ProdukController, 'store']);
Route.put(...); Route.patch(...); Route.delete(...); Route.options(...);
Route.match(['get', 'post'], '/cari', () => { ... });
Route.any('/webhook', () => { ... });

Route.view('/tentang', 'tentang', { tahun: 2026 });
Route.redirect('/lama', '/baru');        // 302
Route.redirect('/lama', '/baru', 301);
Route.permanentRedirect('/lama', '/baru');
Route.fallback(() => view('error', { status: 404 }));
```

## Parameter

```ts
Route.get('/user/{id}', (id) => view('user', { id }));
Route.get('/user/{id}/{tab?}', (id, tab) => { ... }); // tab boleh kosong

Route.get('/user/{id}', ...).where('id', '[0-9]+');
Route.get('/user/{id}', ...).whereNumber('id');
// whereAlpha, whereAlphaNumeric, whereUuid, whereIn('jenis', ['a', 'b'])
Route.get('/cari/{kata}', ...).where('kata', '.*'); // boleh berisi garis miring
```

Yang tidak cocok dengan `where` dijawab 404.

## Nama route

```ts
Route.get('/produk/{id}', [ProdukController, 'show']).name('produk.show');

route('produk.show', { id: 1 });              // http://localhost:3000/produk/1
route('produk.show', { id: 1, tab: 'foto' }); // ...?tab=foto
route('produk.show', { id: 1 }, false);       // /produk/1
return to_route('produk.show', { id: 1 });
```

## Grup

```ts
Route.middleware(['auth', 'verified']).group(() => { ... });
Route.prefix('admin').name('admin.').middleware('auth').group(() => {
  Route.get('/users', [UserController, 'index']).name('users'); // /admin/users, admin.users
});
Route.controller(OrderController).group(() => {
  Route.get('/orders/{id}', 'show');
  Route.post('/orders', 'store');
});
```

Middleware: `auth`, `verified`, `guest`, `throttle:60,1` (60 kali per 1 menit).
Menambah nama: `src/bootstrap/middleware.ts`.

## Resource

```ts
Route.resource('photos', PhotoController);
Route.resource('photos', PhotoController).only(['index', 'show']);
Route.resource('photos', PhotoController).except(['destroy']);
Route.resource('photos', PhotoController).names({ create: 'photos.build' });
Route.resource('photos.comments', CommentController);
Route.apiResource('photos', PhotoController); // tanpa create dan edit
```

| Method | Alamat | Aksi | Nama |
| --- | --- | --- | --- |
| GET | `/photos` | index | photos.index |
| GET | `/photos/create` | create | photos.create |
| POST | `/photos` | store | photos.store |
| GET | `/photos/{photo}` | show | photos.show |
| GET | `/photos/{photo}/edit` | edit | photos.edit |
| PUT/PATCH | `/photos/{photo}` | update | photos.update |
| DELETE | `/photos/{photo}` | destroy | photos.destroy |

Aksi yang tidak ada di controller dilewati.

## Jawaban

```ts
return view('admin.users', { users });          // pages/admin/Users.tsx
return view('home').with('judul', 'Halo');
return redirect('/produk').with('status', 'Tersimpan.'); // tampil lewat components/Status
return redirect().route('produk.index');
return back().withErrors({ nama: 'Sudah dipakai.' });    // useForm().errors.nama
abort(404); abort(403, 'Bukan milik Anda');
```

`request()` = permintaan yang berjalan, `auth().user()` = user yang login atau null,
`app(ProdukService)` = mengambil service di dalam closure.

## Controller

Cukup ditulis di `web.ts`. Controller dan service-nya dibuat otomatis, tanpa file module
dan tanpa mengubah `src/app.module.ts`.

```ts
@Controller() // kosong: alamatnya ada di web.ts
export class ProdukController {
  constructor(private readonly produk: ProdukService) {}

  // tanpa @Param/@Body: parameter alamat masuk berurutan
  async show(id: string) {
    return view('produk.detail', { produk: await this.produk.cari(id) });
  }

  // isian form diperiksa DTO; kesalahan kembali ke bawah inputnya
  async store(@Body() body: ProdukDto) {
    await this.produk.simpan(body);
    return to_route('produk.index').with('status', 'Produk disimpan.');
  }
}
```

Jangan mencampur: kalau satu parameter memakai `@Param()` atau `@Body()`, semua harus.

Controller dengan method `__invoke` cukup ditulis `Route.get('/laporan', ShowLaporan)`.

## Beda dengan Laravel

- Dua route yang saling menutupi (`/user/{id}` di atas `/user/baru`) membuat aplikasi
  berhenti saat menyala dengan pesan yang jelas. Tulis yang lebih khusus di atas.
- Belum ada: `Route::domain`, model binding (`{user}` menjadi data user), `missing`,
  `singleton`, `shallow`, dan middleware di dalam controller Laravel.
- Service harus memakai `@Injectable()`, dan controller `@Controller()`.
