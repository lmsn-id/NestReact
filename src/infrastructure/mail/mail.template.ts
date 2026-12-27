import { __, currentLocale } from '~/support/route/index.js';
import type { MailMessage } from './mail.transport.js';

export interface ActionMail {
  appName: string;
  subject: string;
  greeting: string;
  lines: string[];
  action: { label: string; url: string };
  footer: string;
}

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ]!,
  );

/** Email dengan satu tombol. Semua isi di-escape karena nama berasal dari pengguna. */
export function renderActionMail(mail: ActionMail): Omit<MailMessage, 'to'> {
  const e = escapeHtml;
  const paragraph = (line: string) =>
    `<p style="margin:0 0 16px;line-height:1.6">${e(line)}</p>`;

  return {
    subject: mail.subject,
    text: [
      mail.greeting,
      ...mail.lines,
      `${mail.action.label}: ${mail.action.url}`,
      mail.footer,
    ].join('\n\n'),
    html: `<!doctype html>
<html lang="${currentLocale()}"><body style="margin:0;padding:32px 16px;background:#eef3f9;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#0a1530">
<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:14px;padding:32px;font-size:16px">
<p style="margin:0 0 24px;font-weight:700;color:#d00a3a">${e(mail.appName)}</p>
<h1 style="margin:0 0 16px;font-size:22px">${e(mail.greeting)}</h1>
${mail.lines.map(paragraph).join('\n')}
<p style="margin:24px 0"><a href="${e(mail.action.url)}" style="display:inline-block;background:#d00a3a;color:#fff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px">${e(mail.action.label)}</a></p>
${paragraph(mail.footer)}
<p style="margin:24px 0 0;font-size:13px;color:#51607d;word-break:break-all">${e(__('Tombol tidak berfungsi? Buka alamat ini:'))}<br>${e(mail.action.url)}</p>
</div></body></html>`,
  };
}
