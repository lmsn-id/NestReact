import type { NextFunction, Request, Response } from 'express';

/** Header keamanan untuk semua jawaban. Situs luar yang dipakai ditambahkan di sini. */
export function securityHeaders(appUrl: string, viteDev?: string) {
  const policy = {
    'default-src': ["'self'"],
    'script-src': ["'self'"],
    'style-src': ["'self'", "'unsafe-inline'"], // dibutuhkan progress bar Inertia
    'img-src': ["'self'", 'data:', 'https:'], // foto profil Google dan GitHub
    'font-src': ["'self'"],
    'connect-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'frame-ancestors': ["'none'"], // tidak bisa ditampilkan di dalam situs lain
    // tombol login mengirim form yang dialihkan ke Google atau GitHub
    'form-action': [
      "'self'",
      'https://accounts.google.com',
      'https://github.com',
    ],
  };
  if (viteDev) {
    const socket = viteDev.replace(/^http/, 'ws');
    policy['script-src'].push("'unsafe-inline'", viteDev);
    policy['style-src'].push(viteDev);
    policy['font-src'].push(viteDev);
    policy['connect-src'].push(viteDev, socket);
  }
  const csp = Object.entries(policy)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ');
  const https = appUrl.startsWith('https://');

  return (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Content-Security-Policy', csp);
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (https) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    next();
  };
}
