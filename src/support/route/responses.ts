import { HttpException, NotFoundException } from '@nestjs/common';
import type { InertiaService } from 'inertia-nestjs';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { HttpContext } from '~/common/http/http-context.js';
import { translateValues } from '~/support/i18n/translate.js';
import { route, type RouteParams } from './url.js';

/** Jawaban yang tahu cara mengirim dirinya sendiri. */
export abstract class Responsable {
  abstract send(http: HttpContext, inertia: InertiaService): Promise<void>;
}

const PAGES = join(process.cwd(), 'resources/js/pages');

/** 'home' -> 'Home', 'auth.login' -> 'auth/Login', 'produk/Detail' tetap */
export function componentOf(name: string) {
  const parts = name.split(/[./]/);
  const file = parts.pop()!;
  return [...parts, file.charAt(0).toUpperCase() + file.slice(1)].join('/');
}

export class View extends Responsable {
  constructor(
    readonly name: string,
    readonly data: Record<string, unknown> = {},
    readonly status?: number,
  ) {
    super();
  }

  /** view('home').with('judul', 'Halo') atau .with({ judul: 'Halo' }) */
  with(key: string | Record<string, unknown>, value?: unknown) {
    const extra = typeof key === 'string' ? { [key]: value } : key;
    return new View(this.name, { ...this.data, ...extra }, this.status);
  }

  async send({ req, res }: HttpContext, inertia: InertiaService) {
    const component = componentOf(this.name);
    // di server produksi folder resources/js tidak ikut dikirim
    if (existsSync(PAGES) && !existsSync(join(PAGES, `${component}.tsx`))) {
      throw new Error(
        `View [${this.name}] not found. Buat file resources/js/pages/${component}.tsx`,
      );
    }
    await inertia.render(req, res, component, {
      props: this.data,
      status: this.status,
    });
  }
}

export class Redirect extends Responsable {
  private flash: Record<string, unknown> = {};
  private errors?: Record<string, string>;

  /** tanpa `to` = kembali ke halaman sebelumnya */
  constructor(
    private readonly to?: string,
    private readonly status = 302,
  ) {
    super();
  }

  /** Pesan sekali tampil: redirect('/produk').with('status', 'Tersimpan.') */
  with(key: string, value: unknown) {
    this.flash[key] = value;
    return this;
  }

  /** Kesalahan per input, dibaca useForm().errors */
  withErrors(errors: Record<string, string>) {
    this.errors = errors;
    return this;
  }

  send({ req, res }: HttpContext, inertia: InertiaService) {
    if (Object.keys(this.flash).length)
      inertia.flash(res, translateValues(this.flash));
    if (this.to === undefined || this.errors) {
      const errors = this.errors && translateValues(this.errors);
      inertia.redirectBack(req, res, errors, this.to);
    } else {
      // setelah mengirim form, browser harus membuka tujuan dengan GET
      const form = !['GET', 'HEAD'].includes(req.method);
      res.redirect(form && this.status === 302 ? 303 : this.status, this.to);
    }
    return Promise.resolve();
  }
}

/** Menampilkan resources/js/pages/<Nama>.tsx dengan data sebagai props. */
export const view = (name: string, data?: Record<string, unknown>) =>
  new View(name, data);

export const back = () => new Redirect();

/** redirect('/produk'), redirect().route('produk.index'), redirect().back() */
export function redirect(to: string, status?: number): Redirect;
export function redirect(): {
  route: (name: string, params?: RouteParams) => Redirect;
  back: () => Redirect;
};
export function redirect(to?: string, status?: number) {
  return to === undefined
    ? { route: to_route, back }
    : new Redirect(to, status);
}

/** Pindah ke route bernama: to_route('produk.show', { id: 1 }) */
export function to_route(name: string, params?: RouteParams) {
  return new Redirect(route(name, params, false));
}

/** Berhenti dengan kode kesalahan: abort(404), abort(403, 'Bukan milik Anda') */
export function abort(status: number, message?: string): never {
  if (status === 404) throw new NotFoundException(message);
  throw new HttpException(message ?? `Error ${status}`, status);
}
