import { Inject, Injectable, Optional } from '@nestjs/common';
import type { ModuleRef } from '@nestjs/core';

import { Container } from './container.js';

class UnknownElementException extends Error {}

/** NestJS tiruan yang hanya mengenal isi `known` */
const nest = (known = new Map<unknown, unknown>()) =>
  ({
    get: (token: unknown) => {
      if (!known.has(token)) throw new UnknownElementException();
      return known.get(token);
    },
  }) as unknown as ModuleRef;

@Injectable()
class Repo {}
@Injectable()
class Service {
  constructor(
    readonly repo: Repo,
    @Inject('DB') readonly db: string,
    @Optional() @Inject('TIDAK_ADA') readonly extra?: string,
  ) {}
}
@Injectable()
class First {
  constructor(readonly service: Service) {}
}
@Injectable()
class Second {
  constructor(readonly service: Service) {}
}
class Polos {
  constructor(readonly repo: Repo) {}
}
@Injectable()
class Teks {
  constructor(readonly nama: string) {}
}

describe('Container', () => {
  it('membuat isi constructor sampai ke dalam, satu untuk semua', () => {
    const container = new Container(nest(new Map([['DB', 'mysql']])));
    const { service } = container.resolve(First);
    expect(service.repo).toBeInstanceOf(Repo);
    expect(service.db).toBe('mysql');
    expect(service.extra).toBeUndefined();
    expect(container.resolve(Second).service).toBe(service);
  });

  it('memakai yang sudah terdaftar di NestJS', () => {
    const repo = new Repo();
    const known = new Map<unknown, unknown>([
      [Repo, repo],
      ['DB', 'x'],
    ]);
    expect(new Container(nest(known)).resolve(Service).repo).toBe(repo);
  });

  it('menjelaskan yang tidak bisa dibuat', () => {
    const container = new Container(nest());
    expect(() => container.resolve(First)).toThrow('First -> Service -> DB');
    expect(() => container.resolve(Polos)).toThrow('@Injectable() di atas');
    expect(() => container.resolve(Teks)).toThrow('Teks -> String');
  });
});
