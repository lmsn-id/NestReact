import type { ComponentType } from 'react';
import { createInertiaApp } from '@inertiajs/react';
import type {
  InertiaAppSSRResponse,
  Page,
  SharedPageProps,
} from '@inertiajs/core';
import { renderToString } from 'react-dom/server';
import { loadMessages, withMessages } from '@/lib/i18n';

type PageModule = {
  default: ComponentType<Record<string, unknown>>;
};

/** Tanpa `page`, createInertiaApp() di server mengembalikan fungsi perender. */
type Render = (
  page: Page<SharedPageProps>,
  render: typeof renderToString,
) => Promise<InertiaAppSSRResponse>;

const pages = import.meta.glob<PageModule>('./pages/**/*.tsx');

/** Dipanggil src/support/inertia/ssr.ts untuk halaman yang bisa dibaca mesin pencari. */
export async function render(page: Page<SharedPageProps>) {
  const { appName, locale } = page.props;
  const messages = await loadMessages(locale.current);

  const app: unknown = await createInertiaApp({
    withApp: withMessages(locale.current, messages),
    strictMode: true,
    title: (title) => (title ? `${title} | ${appName}` : appName),
    resolve: async (name) => {
      const load = pages[`./pages/${name}.tsx`];
      if (!load) throw new Error(`Page not found: ${name}`);
      return (await load()).default;
    },
  });
  return (app as Render)(page, renderToString);
}
