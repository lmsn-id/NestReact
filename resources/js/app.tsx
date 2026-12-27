import '../css/app.css';
import type { ComponentType } from 'react';
import { createInertiaApp } from '@inertiajs/react';
import { loadMessages, withMessages } from '@/lib/i18n';

type PageModule = {
  default: ComponentType<Record<string, unknown>>;
};

// diisi server dari APP_NAME, jadi ikut .env tanpa build ulang
const appName =
  document.querySelector<HTMLMetaElement>('meta[name="application-name"]')
    ?.content || 'App';
const pages = import.meta.glob<PageModule>('./pages/**/*.tsx');

const locale = document.documentElement.lang;
const messages = await loadMessages(locale);

void createInertiaApp({
  withApp: withMessages(locale, messages),
  title: (title) => (title ? `${title} | ${appName}` : appName),

  resolve: async (name) => {
    const page = pages[`./pages/${name}.tsx`];

    if (!page) {
      throw new Error(`Page not found: ${name}`);
    }

    const module = await page();
    return module.default;
  },

  strictMode: true,

  progress: {
    color: '#4B5563',
  },
});
