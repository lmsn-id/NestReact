import { Controller, Get, Header } from '@nestjs/common';

import { locales, localizePath, splitLocale } from '~/support/i18n/locale.js';
import { routes } from '~/support/route/registry.js';

const origin = () =>
  new URL(process.env.APP_URL || 'http://localhost:3000').origin;

const absolute = (path: string, locale: string) => {
  const local = localizePath(path, locale);
  return `${origin()}${local === '/' ? '/' : local.replace(/\/$/, '')}`;
};

/** Alamat halaman ini di setiap bahasa, untuk <link rel="alternate" hreflang> */
export function alternates(url: string, locale: string) {
  const path = splitLocale(url)[1].replace(/[?#].*$/s, '');
  return {
    canonical: absolute(path, locale),
    alternates: [
      ...locales().all.map((code) => ({
        lang: code,
        href: absolute(path, code),
      })),
      { lang: 'x-default', href: absolute(path, locales().default) },
    ],
  };
}

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

@Controller()
export class SeoController {
  /** Semua route GET tanpa middleware dan tanpa {parameter}, di setiap bahasa. */
  @Get('sitemap.xml')
  @Header('Content-Type', 'application/xml')
  sitemap() {
    const urls = routes
      .filter(
        ({ verbs, uri, middlewares, isFallback }) =>
          verbs !== 'ANY' &&
          verbs.includes('GET') &&
          !uri.includes('{') &&
          !middlewares.length &&
          !isFallback,
      )
      .flatMap(({ uri }) =>
        locales().all.map((locale) => {
          const { canonical, alternates: links } = alternates(uri, locale);
          const items = links.map(
            ({ lang, href }) =>
              `<xhtml:link rel="alternate" hreflang="${lang}" href="${escapeXml(href)}"/>`,
          );
          return `<url><loc>${escapeXml(canonical)}</loc>${items.join('')}</url>`;
        }),
      );
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`;
  }

  @Get('robots.txt')
  @Header('Content-Type', 'text/plain')
  robots() {
    return `User-agent: *\nDisallow: /api/\n\nSitemap: ${origin()}/sitemap.xml\n`;
  }
}
