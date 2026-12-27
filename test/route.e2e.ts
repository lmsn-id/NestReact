import { Body, Controller, Injectable } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { IsNotEmpty } from 'class-validator';

import { AuthActions } from '~/modules/auth/auth.actions.js';
import { routes } from '~/support/route/registry.js';
import {
  abort,
  auth,
  back,
  redirect,
  request,
  Route,
  to_route,
  view,
} from '~/support/route/index.js';
import { browser } from './client.js';

class PesanDto {
  @IsNotEmpty({ message: 'Isi wajib diisi.' })
  isi: string;
}

@Injectable()
class PesanService {
  constructor(private readonly actions: AuthActions) {}
  siap() {
    return typeof this.actions.run === 'function';
  }
}

// sengaja tidak didaftarkan di module mana pun
@Controller()
class PesanController {
  constructor(private readonly pesan: PesanService) {}

  siap() {
    return { siap: this.pesan.siap() };
  }
  show(id: string, tab?: string) {
    return { id, tab: tab ?? null };
  }
  store(@Body() body: PesanDto) {
    return body;
  }
}

let app: NestExpressApplication;

beforeAll(async () => {
  Route.prefix('uji')
    .name('uji.')
    .group(() => {
      Route.get('/teks', () => 'Halo');
      Route.get('/json', () => ({ ok: true, login: auth().check() }));
      Route.get('/angka/{id}', (id) => ({ id }))
        .whereNumber('id')
        .name('angka');
      Route.get('/cari/{kata}', (kata) => ({ kata })).where('kata', '.*');
      Route.get('/pilih/{jenis}', (jenis) => jenis).whereIn('jenis', [
        'a',
        'b',
      ]);
      Route.controller(PesanController).group(() => {
        Route.get('/pesan/{id}/{tab?}', 'show');
        Route.post('/pesan', 'store');
        Route.get('/siap', 'siap');
      });
      Route.match(['put', 'patch'], '/dua', () => ({
        method: request().method,
      }));
      Route.any('/semua', () => request().method);
      Route.redirect('/lama', '/uji/teks');
      Route.permanentRedirect('/pindah', '/uji/teks');
      Route.get('/ke-angka', () => to_route('uji.angka', { id: 7 }));
      Route.get('/halaman', () => view('home').with('description', 'Tes'));
      Route.get('/tak-ada', () => view('tidak.ada'));
      Route.get('/larang', () => abort(403));
      Route.post('/simpan', () =>
        redirect('/uji/halaman').with('status', 'Tersimpan.'),
      );
      Route.post('/gagal', () => back().withErrors({ isi: 'Salah.' }));
      Route.get('/batas', () => 'ok').middleware('throttle:2,1');
      Route.view('/lihat', 'home', { description: 'x' });
    });
  Route.fallback(() => view('error', { status: 404 }));

  // route harus sudah tertulis sebelum aplikasi dimuat
  const { createApp } = await import('~/bootstrap/app.js');
  app = await createApp();
  await app.init();
});
afterAll(async () => {
  await app.close();
  routes.length = 0;
});

const get = (path: string) => browser(app).send('get', `/uji${path}`);

it('home tampil lewat view()', async () => {
  expect((await browser(app).page('/')).component).toBe('Home');
});

it('teks dan JSON', async () => {
  expect((await get('/teks')).text).toBe('Halo');
  expect((await get('/json')).body).toEqual({ ok: true, login: false });
});

it('controller dan service dikenali tanpa module', async () => {
  expect((await get('/siap')).body).toEqual({ siap: true });
});

it('parameter dan where', async () => {
  expect((await get('/angka/12')).body).toEqual({ id: '12' });
  expect((await get('/angka/abc')).status).toBe(404);
  expect((await get('/cari/a/b')).body).toEqual({ kata: 'a/b' });
  expect((await get('/pilih/b')).text).toBe('b');
  expect((await get('/pilih/bc')).status).toBe(404);
  expect((await get('/pesan/3')).body).toEqual({ id: '3', tab: null });
  expect((await get('/pesan/3/x')).body).toEqual({ id: '3', tab: 'x' });
});

it('match dan any', async () => {
  const { send } = browser(app);
  expect((await send('patch', '/uji/dua', {})).body).toEqual({
    method: 'PATCH',
  });
  expect((await send('delete', '/uji/semua')).text).toBe('DELETE');
});

it('redirect', async () => {
  const cek = async (path: string) => {
    const { status, headers } = await get(path);
    return [status, headers.location];
  };
  expect(await cek('/lama')).toEqual([302, '/uji/teks']);
  expect(await cek('/pindah')).toEqual([301, '/uji/teks']);
  expect(await cek('/ke-angka')).toEqual([302, '/uji/angka/7']);
});

it('with() dan withErrors() sampai ke halaman berikutnya', async () => {
  const { send, page } = browser(app);
  expect((await send('post', '/uji/simpan', {})).status).toBe(303);
  const after = await page('/uji/halaman');
  expect(after.flash?.status).toBe('Tersimpan.');
  expect(after.props.description).toBe('Tes');
  const gagal = await send('post', '/uji/gagal', {}, '/uji/halaman');
  expect(gagal.headers.location).toContain('/uji/halaman');
  expect((await page('/uji/halaman')).props.errors.isi).toBe('Salah.');
});

it('DTO controller tetap diperiksa', async () => {
  const { send, page } = browser(app);
  expect(
    (await send('post', '/uji/pesan', { isi: 'a', lain: 1 })).body,
  ).toEqual({ isi: 'a' });
  await send('post', '/uji/pesan', {}, '/uji/halaman');
  expect((await page('/uji/halaman')).props.errors.isi).toBe(
    'Isi wajib diisi.',
  );
});

it('throttle, abort, view yang tidak ada, dan fallback', async () => {
  const { send, page } = browser(app);
  const kode: number[] = [];
  for (let i = 0; i < 3; i++)
    kode.push((await send('get', '/uji/batas')).status);
  expect(kode).toEqual([200, 200, 429]);
  expect((await get('/larang')).status).toBe(403);
  expect((await get('/tak-ada')).status).toBe(500);
  expect((await page('/entah/di/mana')).component).toBe('Error');
  expect((await page('/login')).component).toBe('auth/Login');
  expect((await send('get', '/api/auth/ok')).status).toBe(200);
});
