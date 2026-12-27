import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';

import { createApp } from '~/bootstrap/app.js';
import { MAIL } from '~/infrastructure/mail/mail.module.js';
import type {
  MailMessage,
  MailTransport,
} from '~/infrastructure/mail/mail.transport.js';
import { browser, freshEmail, PASSWORD } from './client.js';

let app: NestExpressApplication;
const inbox: MailMessage[] = [];

beforeAll(async () => {
  app = await createApp();
  await app.init();
  vi.spyOn(app.get<MailTransport>(MAIL), 'send').mockImplementation(
    (message) => {
      inbox.push(message);
      return Promise.resolve();
    },
  );
});
afterAll(() => app.close());

const html = (path: string, cookie = '') =>
  request(app.getHttpServer())
    .get(path)
    .set('Accept', 'text/html')
    .set('Cookie', cookie);

describe('alamat bahasa', () => {
  it('/ bahasa utama, /en Inggris, lengkap dengan hreflang', async () => {
    const id = (await html('/')).text;
    expect(id).toContain("<html lang='id'>");
    const en = await html('/en');
    expect(en.text).toContain("<html lang='en'>");
    expect(en.text).toContain(
      "<link rel='canonical' href='http://localhost:3000/en' />",
    );
    expect(en.text).toContain(
      "<link rel='alternate' hreflang='id' href='http://localhost:3000/' />",
    );
    expect(en.text).toContain("hreflang='x-default'");
    expect(String(en.headers['set-cookie'])).toContain('locale=en');
  });

  it('/id pindah ke alamat tanpa awalan', async () => {
    const { status, headers } = await html('/id/login?a=1');
    expect([status, headers.location]).toEqual([301, '/login?a=1']);
  });

  it('pilihan bahasa diingat, kecuali untuk /api dan file', async () => {
    const page = await html('/login?a=1', 'locale=en');
    expect([page.status, page.headers.location]).toEqual([
      302,
      '/en/login?a=1',
    ]);
    expect((await html('/api/auth/ok', 'locale=en')).status).toBe(200);
    const file = await request(app.getHttpServer())
      .get('/logo.webp')
      .set('Cookie', 'locale=en');
    expect(file.status).toBe(200);
    expect((await html('/login', 'locale=xx')).status).toBe(200);
  });

  it('awalan yang bukan bahasa tetap alamat biasa', async () => {
    expect((await html('/english')).status).toBe(404);
    expect((await html('/en/tidak-ada')).status).toBe(404);
  });

  it('sitemap dan robots', async () => {
    const { text } = await html('/sitemap.xml');
    expect(text).toContain('<loc>http://localhost:3000/en</loc>');
    expect(text).not.toContain('dashboard');
    expect((await html('/robots.txt')).text).toContain('/sitemap.xml');
  });
});

describe('pesan server dalam bahasa Inggris', () => {
  it('validasi, kesalahan login, redirect, email, dan flash', async () => {
    const { send, page } = browser(app);
    await page('/en/login');

    await send('post', '/login', { email: 'x', password: '' }, '/en/login');
    const { errors } = (await page('/en/login')).props;
    expect(errors.email).toBe('Enter a valid email address.');
    expect(errors.password).toBe('The password is required.');

    await send(
      'post',
      '/login',
      { email: freshEmail(), password: 'salah' },
      '/en/login',
    );
    expect((await page('/en/login')).props.errors.email).toBe(
      'The email or password is incorrect.',
    );

    const email = freshEmail();
    const register = await send(
      'post',
      '/register',
      {
        name: 'Tes',
        email,
        password: PASSWORD,
        passwordConfirmation: PASSWORD,
      },
      '/en/register',
    );
    expect(register.headers.location).toBe('/en/dashboard');
    expect((await send('get', '/en/dashboard')).headers.location).toBe(
      '/en/verify-email',
    );
    await vi.waitFor(() => {
      const mail = inbox.find((item) => item.to === email)!;
      expect(mail.subject).toBe('Verify your email address');
      expect(mail.text).toContain('valid for 1 hour.');
      expect(mail.html).toContain('<html lang="en">');
    });

    await send('patch', '/profile', { name: 'Budi', email }, '/en/profile');
    expect((await page('/en/profile')).flash?.status).toBe('Profile saved.');
  });

  it('halaman Indonesia tetap Indonesia walau cookie lain', async () => {
    const { send, page } = browser(app);
    await send('post', '/login', { email: 'x', password: 'x' }, '/login');
    expect((await page('/login')).props.errors.email).toBe(
      'Tulis alamat email yang benar.',
    );
  });

  it('jawaban JSON ikut diterjemahkan', async () => {
    const { body } = await request(app.getHttpServer())
      .post('/login')
      .set('Origin', 'https://jahat.com')
      .set('Cookie', 'locale=en')
      .set('Accept', 'application/json')
      .send({});
    expect(body.message).toBe('Request origin rejected');
  });
});
