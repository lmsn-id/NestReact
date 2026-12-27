import type { NestExpressApplication } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import request from 'supertest';

let counter = 0;
/** IP baru tiap pemanggilan, supaya batas percobaan antar tes tidak tercampur */
export const freshIp = () => `10.0.${counter >> 8}.${counter++ & 255}`;
export const freshEmail = () => `${randomUUID()}@example.com`;
export const PASSWORD = 'rahasia-123';

/** Browser tiruan: menyimpan cookie dan mengirim permintaan seperti Inertia. */
export function browser(app: NestExpressApplication, ip = freshIp()) {
  const agent = request.agent(app.getHttpServer());
  type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

  const send = (method: Method, path: string, body?: object, from = path) => {
    const call = agent[method](path)
      .set('X-Forwarded-For', ip)
      .set('Host', 'localhost:3000')
      .set('Origin', 'http://localhost:3000')
      .set('Referer', `http://localhost:3000${from}`);
    if (method !== 'get') void call.set('X-Inertia', 'true');
    return body ? call.send(body) : call;
  };
  /** isi halaman: { component, props, flash } */
  const page = async (path: string) => {
    const { text } = await send('get', path);
    const json = /data-page=["']app["'][^>]*>(.*?)<\/script>/s.exec(text)?.[1];
    return JSON.parse(json ?? 'null') as {
      component: string;
      props: Record<string, any>;
      flash?: Record<string, string>;
    };
  };
  const register = async (email = freshEmail()) => {
    await send('post', '/register', {
      name: 'Tes',
      email,
      password: PASSWORD,
      passwordConfirmation: PASSWORD,
    });
    return email;
  };
  return { send, page, register, agent };
}
