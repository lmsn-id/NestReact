import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';

import { createApp } from '~/bootstrap/app.js';
import { user } from '~/database/migration/user.js';
import {
  DATABASE,
  type Database,
} from '~/infrastructure/database/database.types.js';
import { MAIL } from '~/infrastructure/mail/mail.module.js';
import type {
  MailMessage,
  MailTransport,
} from '~/infrastructure/mail/mail.transport.js';
import { browser, freshEmail, freshIp, PASSWORD } from './client.js';

let app: NestExpressApplication;
let mail: MailTransport;
const inbox: MailMessage[] = [];

beforeAll(async () => {
  app = await createApp();
  await app.init();
  mail = app.get<MailTransport>(MAIL);
  vi.spyOn(mail, 'send').mockImplementation((message) => {
    inbox.push(message);
    return Promise.resolve();
  });
});
afterAll(() => app.close());

const verify = (email: string) =>
  app
    .get<Database>(DATABASE)
    .update(user)
    .set({ emailVerified: true })
    .where(eq(user.email, email));
const mailTo = (email: string, subject: string) =>
  vi.waitFor(() => {
    const found = inbox.findLast(
      (item) => item.to === email && item.subject.includes(subject),
    );
    if (!found) throw new Error('email belum ada');
    return found.text;
  });

describe('daftar dan verifikasi', () => {
  it('daftar, buka link email, lalu dashboard terbuka', async () => {
    const { send, page, register } = browser(app);
    const email = await register();
    expect((await send('get', '/dashboard')).headers.location).toBe(
      '/verify-email',
    );

    const link = /http\S+/.exec(await mailTo(email, 'Verifikasi'))![0];
    await send('get', link.replace('http://localhost:3000', ''));
    expect((await page('/dashboard')).component).toBe('Dashboard');
  });

  it('password terlalu pendek tidak menghabiskan jatah pendaftaran', async () => {
    const { send, page, register } = browser(app);
    for (let i = 0; i < 5; i++) {
      await send('post', '/register', {
        name: 'Tes',
        email: freshEmail(),
        password: 'abc',
        passwordConfirmation: 'abc',
      });
      expect((await page('/register')).props.errors.password).toContain(
        'minimal 8',
      );
    }
    await register();
    expect((await send('get', '/profile')).status).toBe(200);
  });
});

describe('login', () => {
  const salah = { password: 'salah' };

  it('terkunci pada percobaan keempat untuk email yang sama', async () => {
    const email = await browser(app).register();
    const { send, page } = browser(app);
    for (let i = 0; i < 3; i++) {
      await send('post', '/login', { email, ...salah });
      expect((await page('/login')).props.errors.email).toContain(
        'tidak cocok',
      );
    }
    await send('post', '/login', { email, password: PASSWORD });
    expect((await page('/login')).props.errors.email).toContain(
      'Terlalu banyak',
    );
  });

  it('satu IP tidak bisa mencoba banyak email', async () => {
    const { send, page } = browser(app);
    const errors: string[] = [];
    for (let i = 0; i < 25; i++) {
      await send('post', '/login', { email: freshEmail(), ...salah });
      errors.push((await page('/login')).props.errors.email);
    }
    expect(errors.filter((text) => text.includes('tidak cocok'))).toHaveLength(
      20,
    );
    expect(errors.filter((text) => text.includes('Terlalu'))).toHaveLength(5);
  });

  it('kembali ke halaman yang tadinya dibuka, dan logout mematikan cookie lama', async () => {
    const email = await browser(app).register();
    await verify(email);
    const { send, agent } = browser(app);
    expect((await send('get', '/profile')).headers.location).toBe('/login');
    const login = await send('post', '/login', { email, password: PASSWORD });
    expect(login.headers.location).toBe('/profile');

    const cookies = login.headers['set-cookie'] as unknown as string[];
    const old = cookies.find((item) => item.startsWith('app.session_token='))!;
    await send('post', '/logout');
    const again = await agent.get('/profile').set('Cookie', old.split(';')[0]);
    expect(again.headers.location).toBe('/login');
  });
});

describe('lupa password', () => {
  it('orang lain tidak bisa menghabiskan jatah pemilik email', async () => {
    const email = await browser(app).register();
    const jahat = browser(app);
    for (let i = 0; i < 4; i++)
      await jahat.send('post', '/forgot-password', { email });
    expect((await jahat.page('/forgot-password')).props.errors.email).toContain(
      'Terlalu',
    );

    const pemilik = browser(app);
    await pemilik.send('post', '/forgot-password', { email });
    expect((await pemilik.page('/forgot-password')).flash?.status).toContain(
      'link reset',
    );

    const token = /reset-password\/(\S+)/.exec(
      await mailTo(email, 'Atur ulang'),
    )![1];
    const baru = 'password-baru-1';
    await pemilik.send('post', '/reset-password', {
      token,
      password: baru,
      passwordConfirmation: baru,
    });
    const login = await browser(app).send('post', '/login', {
      email,
      password: baru,
    });
    expect(login.headers.location).toBe('/dashboard');
  });

  it('memberi tahu kalau server email mati, tanpa membedakan email', async () => {
    const terdaftar = await browser(app).register();
    Object.assign(
      app.get((await import('~/modules/auth/auth.mailer.js')).AuthMailer),
      {
        readyUntil: 0,
      },
    );
    const mati = vi.spyOn(mail, 'verify').mockRejectedValue(new Error('mati'));
    for (const email of [terdaftar, freshEmail()]) {
      const { send, page } = browser(app);
      await send('post', '/forgot-password', { email });
      expect((await page('/forgot-password')).props.errors.email).toContain(
        'belum bisa dikirim',
      );
    }
    mati.mockRestore();
  });
});

describe('profil', () => {
  it('menyimpan nama, menolak isian kosong, dan menghapus akun', async () => {
    const { send, page, register } = browser(app);
    const email = await register();
    const saved = await send('patch', '/profile', { name: 'Budi', email });
    expect([saved.status, saved.headers.location]).toEqual([303, '/profile']);
    const after = await page('/profile');
    expect(after.props.auth.user.name).toBe('Budi');
    expect(after.flash?.status).toBe('Profil sudah disimpan.');

    await send('patch', '/profile', { name: ' ', email });
    expect((await page('/profile')).props.errors.name).toContain('wajib');

    await send(
      'put',
      '/profile/password',
      {
        currentPassword: 'salah',
        password: 'password-baru-1',
        passwordConfirmation: 'password-baru-1',
      },
      '/profile',
    );
    expect((await page('/profile')).props.errors.currentPassword).toContain(
      'salah',
    );

    const gone = await send('delete', '/profile', { deletePassword: PASSWORD });
    expect(gone.headers.location).toBe('/');
    expect((await send('get', '/profile')).headers.location).toBe('/login');
  });

  it('mengeluarkan perangkat lain dari dashboard', async () => {
    const satu = browser(app);
    const email = await satu.register();
    await verify(email);
    const dua = browser(app);
    await dua.send('post', '/login', { email, password: PASSWORD });
    const { devices } = (await satu.page('/dashboard')).props;
    const lain = devices.find((item: { current: boolean }) => !item.current);
    await satu.send('delete', `/dashboard/sessions/${lain.id}`);
    expect((await dua.send('get', '/dashboard')).headers.location).toBe(
      '/login',
    );
    expect((await satu.page('/dashboard')).props.devices).toHaveLength(1);
  });
});

describe('keamanan umum', () => {
  it('menolak form dari situs lain dan mengirim header keamanan', async () => {
    const { agent, send } = browser(app, freshIp());
    const jahat = await agent
      .post('/login')
      .set('Origin', 'https://jahat.com')
      .send({});
    expect(jahat.status).toBe(403);
    const { headers } = await send('get', '/login');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['content-security-policy']).toContain(
      "frame-ancestors 'none'",
    );
  });
});
