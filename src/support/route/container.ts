import type { Type } from '@nestjs/common';
import type { ModuleRef } from '@nestjs/core';

type Token = Type<unknown> | string | symbol;
interface Injected {
  index: number;
  param: Token;
}

// nama metadata NestJS untuk isi constructor
const TYPES = 'design:paramtypes';
const TOKENS = 'self:paramtypes'; // dari @Inject(...)
const OPTIONAL = 'optional:paramtypes'; // dari @Optional()

const isClass = (token: unknown): token is Type<unknown> =>
  typeof token === 'function' &&
  ![Object, String, Number, Boolean, Array, Function, Promise].includes(
    token as never,
  );
const label = (token: unknown) =>
  typeof token === 'function' ? token.name : String(token);

/**
 * Seperti service container Laravel: controller dan service yang dipakai route
 * dibuat otomatis, tanpa didaftarkan di module. Yang sudah terdaftar di NestJS
 * (AuthActions, database, dan lainnya) tetap dipakai yang itu.
 */
export class Container {
  private readonly made = new Map<Token, unknown>();

  constructor(private readonly nest: ModuleRef) {}

  resolve<T>(type: Type<T>): T {
    return this.get(type, []) as T;
  }

  private get(token: Token, path: Token[]): unknown {
    if (this.made.has(token)) return this.made.get(token);
    try {
      return this.nest.get<unknown>(token, { strict: false });
    } catch (error) {
      if ((error as Error).constructor.name !== 'UnknownElementException') {
        throw error;
      }
    }
    const trail = [...path, token].map(label).join(' -> ');
    if (!isClass(token)) {
      throw new Error(
        `${trail}: tidak bisa dibuat otomatis. Pakai class di constructor, atau @Inject() dengan nama yang sudah terdaftar`,
      );
    }
    if (path.includes(token)) throw new Error(`Saling membutuhkan: ${trail}`);

    const instance = this.make(token, [...path, token], trail);
    this.made.set(token, instance); // satu untuk seluruh aplikasi
    return instance;
  }

  private make(type: Type<unknown>, path: Token[], trail: string) {
    const types = (Reflect.getMetadata(TYPES, type) ?? []) as Token[];
    const tokens = (Reflect.getMetadata(TOKENS, type) ?? []) as Injected[];
    const optional = (Reflect.getMetadata(OPTIONAL, type) ?? []) as number[];
    if (types.length < type.length) {
      throw new Error(
        `${trail}: tambahkan @Injectable() di atas class ${type.name}`,
      );
    }
    const args = types.map((declared, index) => {
      const token = tokens.find((item) => item.index === index)?.param;
      try {
        return this.get(token ?? declared, path);
      } catch (error) {
        if (optional.includes(index)) return undefined;
        throw error;
      }
    });
    return new type(...args);
  }
}
