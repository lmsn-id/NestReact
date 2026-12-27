import { Logger } from '@nestjs/common';
import type { InertiaPage, SsrGateway } from 'inertia-nestjs';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

type Render = (page: InertiaPage) => Promise<{ head: string[]; body: string }>;

/**
 * Halaman publik dikirim sudah berisi teks, supaya terbaca mesin pencari.
 * Aktif sendiri setelah `pnpm build`; tidak butuh proses atau port tambahan.
 */
export async function ssrGateway(): Promise<SsrGateway | null> {
  const file = join(process.cwd(), 'bootstrap/ssr/ssr.mjs');
  if (process.env.VITE_DEV_SERVER || !existsSync(file)) return null;

  const { render } = (await import(pathToFileURL(file).href)) as {
    render: Render;
  };
  const logger = new Logger('SSR');
  return {
    async dispatch(page: InertiaPage) {
      const { user } = (page.props.auth ?? {}) as { user?: unknown };
      if (user) return null; // halaman setelah login tidak dibaca mesin pencari
      try {
        return await render(page);
      } catch (error) {
        logger.error(`${page.component}: ${String(error)}`);
        return null; // browser yang menampilkan, seperti tanpa SSR
      }
    },
  };
}
