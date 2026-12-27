/**
 * Terjemahan otomatis. Anda hanya menulis bahasa Indonesia:
 *
 *  1. Halaman React   → lang/id.json, dipakai lewat useTranslations()
 *  2. Pesan NestJS    → langsung di kode, diambil otomatis dari src/ lalu masuk
 *                       ke lang/server/<bahasa>.json
 *
 *  - teks baru            → diterjemahkan
 *  - teks sumber berubah  → diterjemahkan ulang
 *  - teks dihapus         → dihapus dari file terjemahan
 *  - hasil edit manual    → tidak ditimpa selama teks sumbernya tidak berubah
 *
 * Mendukung {name}, format ICU ({n, plural, ...}, select) dan tag <b>…</b>.
 *
 * Opsi:  --watch   terus memantau perubahan (dipakai `pnpm dev`)
 *        --strict  gagal kalau ada yang belum diterjemahkan
 * .env:  APP_LOCALES=id,en            daftar bahasa
 *        GOOGLE_TRANSLATE_API_KEY=    boleh kosong: memakai endpoint gratis Google
 *                                     (tidak resmi, bisa dibatasi sewaktu-waktu)
 *        I18N_PROVIDER=mock           penerjemah palsu untuk uji: "[en] teks"
 */
import 'dotenv/config';
import { createHash } from 'node:crypto';
import { existsSync, watch } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';

// ---------- tipe ----------
type Messages = { [key: string]: string | Messages };
type FlatMessages = Record<string, string>;
type Lock = Record<string, Record<string, string>>;
type Provider = (text: string, from: string, to: string) => Promise<string>;
type Branch = { pre: string; sel: string; mid: string; body: MsgNode[] };
type MsgNode =
  | { t: 'text'; v: string }
  | { t: 'raw'; v: string }
  | { t: 'icu'; head: string; branches: Branch[] };

// ---------- konfigurasi ----------
const SOURCE = 'id'; // sama dengan SOURCE_LOCALE di src/config/locale.config.ts
const root = path.resolve(import.meta.dirname, '..');
const langDir = path.join(root, 'lang');
const serverDir = path.join(langDir, 'server');
const lockFile = path.join(langDir, '.lock.json');
const targets = (process.env.APP_LOCALES || 'id,en')
  .split(',')
  .map((code) => code.trim())
  .filter((code) => code && code !== SOURCE);
const strict = process.argv.includes('--strict');

// ---------- util JSON bersarang ----------
function flatten(
  obj: Messages,
  prefix = '',
  out: FlatMessages = {},
): FlatMessages {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out[key] = v;
    else if (v && typeof v === 'object' && !Array.isArray(v))
      flatten(v, key, out);
    else
      throw new Error(
        `Nilai "${key}" harus string atau objek (array tidak didukung).`,
      );
  }
  return out;
}

function unflatten(flat: FlatMessages, order: string[]): Messages {
  const out: Messages = {};
  for (const key of order) {
    if (!(key in flat)) continue;
    const parts = key.split('.');
    const last = parts.pop() as string;
    let node = out;
    for (const p of parts) {
      const child = node[p];
      if (typeof child === 'object') node = child;
      else {
        const created: Messages = {};
        node[p] = created;
        node = created;
      }
    }
    node[last] = flat[key];
  }
  return out;
}

const sha = (s: string) =>
  createHash('sha1').update(s).digest('hex').slice(0, 12);

async function readJson<T>(file: string, fallback: T): Promise<T> {
  return existsSync(file)
    ? (JSON.parse(await readFile(file, 'utf8')) as T)
    : fallback;
}

// ---------- parser ICU sederhana ----------
const TAG = /^<\/?[a-zA-Z][\w-]*\s*\/?>/;

function parseMessage(
  s: string,
  i = 0,
  inBranch = false,
  inPlural = false,
): { nodes: MsgNode[]; end: number } {
  const nodes: MsgNode[] = [];
  let text = '';
  const flush = () => {
    if (text) nodes.push({ t: 'text', v: text });
    text = '';
  };
  while (i < s.length) {
    const c = s[i];
    if (inBranch && c === '}') break;
    if (c === '{') {
      flush();
      const r = parseArg(s, i, inPlural);
      nodes.push(r.node);
      i = r.end;
    } else if (c === '<' && TAG.test(s.slice(i))) {
      flush();
      const tag = s.slice(i).match(TAG)?.[0] ?? '<';
      nodes.push({ t: 'raw', v: tag });
      i += tag.length;
    } else if (c === "'" && s[i + 1] === "'") {
      flush();
      nodes.push({ t: 'raw', v: "''" });
      i += 2;
    } else if (c === "'" && /[{}<]/.test(s[i + 1] ?? '')) {
      flush();
      const close = s.indexOf("'", i + 1);
      const end = close === -1 ? s.length : close + 1;
      nodes.push({ t: 'raw', v: s.slice(i, end) });
      i = end;
    } else if (c === '#' && inPlural) {
      flush();
      nodes.push({ t: 'raw', v: '#' });
      i++;
    } else {
      text += c;
      i++;
    }
  }
  flush();
  return { nodes, end: i };
}

function parseArg(
  s: string,
  start: number,
  inPlural: boolean,
): { node: MsgNode; end: number } {
  // s[start] === "{"
  let i = start + 1;
  const readUntil = (re: RegExp) => {
    const from = i;
    while (i < s.length && !re.test(s[i])) i++;
    return s.slice(from, i);
  };
  readUntil(/[,}]/);
  if (s[i] === '}')
    return { node: { t: 'raw', v: s.slice(start, i + 1) }, end: i + 1 };
  i++; // koma
  const type = readUntil(/[,}]/).trim();
  if (!['plural', 'select', 'selectordinal'].includes(type) || s[i] !== ',') {
    // number/date/time dll → salin apa adanya sampai kurung penutup
    let depth = 1;
    i = start + 1;
    while (i < s.length && depth > 0) {
      if (s[i] === '{') depth++;
      else if (s[i] === '}') depth--;
      i++;
    }
    return { node: { t: 'raw', v: s.slice(start, i) }, end: i };
  }
  i++; // koma setelah type
  let head = s.slice(start, i);
  const branches: Branch[] = [];
  while (i < s.length) {
    const ws = readUntil(/\S/);
    if (s[i] === '}') {
      i++;
      break;
    }
    const sel = readUntil(/[\s{]/);
    const ws2 = readUntil(/\S/);
    if (sel.startsWith('offset:')) {
      head += `${ws}${sel}`;
      continue;
    }
    i++; // "{"
    const r = parseMessage(s, i, true, type !== 'select' || inPlural);
    i = r.end + 1; // lewati "}"
    branches.push({ pre: ws, sel, mid: ws2, body: r.nodes });
  }
  return { node: { t: 'icu', head, branches }, end: i };
}

// ---------- provider terjemahan ----------
const MARK = /\{\$(\d+)\}/g;
const protect = (s: string) =>
  s.replace(MARK, (m) => `<span translate="no">${m}</span>`);
const restore = (s: string) =>
  s.replace(/<span[^>]*>\s*(\{\$\d+\})\s*<\/span>/g, '$1');

async function withRetry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {
  let err: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      err = e;
      await new Promise((r) => setTimeout(r, 500 * 2 ** i));
    }
  }
  throw err;
}

const decode = (s: string) =>
  s
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const googleOfficial: Provider = async (text, from, to) => {
  const res = await fetch(
    `https://translation.googleapis.com/language/translate/v2?key=${process.env.GOOGLE_TRANSLATE_API_KEY}`,
    {
      method: 'POST',
      signal: AbortSignal.timeout(10_000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        q: protect(text),
        source: from,
        target: to,
        format: 'html',
      }),
    },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as {
    data: { translations: { translatedText: string }[] };
  };
  return decode(json.data.translations[0].translatedText);
};

const googleFree: Provider = async (text, from, to) => {
  const url = new URL('https://translate.googleapis.com/translate_a/single');
  url.search = new URLSearchParams({
    client: 'gtx',
    sl: from,
    tl: to,
    dt: 't',
    q: protect(text),
  }).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as string[][][];
  return decode(data[0].map((part) => part[0]).join(''));
};

const mock: Provider = async (text, _from, to) => `[${to}] ${text}`;

const provider: Provider =
  process.env.I18N_PROVIDER === 'mock'
    ? mock
    : process.env.GOOGLE_TRANSLATE_API_KEY
      ? googleOfficial
      : googleFree;

// Terjemahkan satu daftar node. Bagian non-teks diganti penanda {$n} lalu dikembalikan.
async function translateNodes(
  nodes: MsgNode[],
  from: string,
  to: string,
): Promise<string> {
  const slots: string[] = [];
  let sentence = '';
  for (const n of nodes) {
    if (n.t === 'text') sentence += n.v;
    else {
      let value: string;
      if (n.t === 'raw') value = n.v;
      else {
        const parts: string[] = [];
        for (const b of n.branches)
          parts.push(
            `${b.pre}${b.sel}${b.mid}{${await translateNodes(b.body, from, to)}}`,
          );
        value = `${n.head}${parts.join('')}}`;
      }
      sentence += `{$${slots.length}}`;
      slots.push(value);
    }
  }
  const letters = sentence.replace(MARK, '');
  if (!/\p{L}/u.test(letters))
    return slots.length
      ? sentence.replace(MARK, (_, i: string) => slots[Number(i)])
      : sentence;

  const lines = await Promise.all(
    sentence
      .split('\n')
      .map((line) =>
        /\p{L}/u.test(line.replace(MARK, ''))
          ? withRetry(() => provider(line, from, to))
          : line,
      ),
  );
  const out = restore(lines.join('\n'));
  const count = (s: string) => (s.match(MARK) ?? []).sort().join();
  if (count(sentence) !== count(out))
    throw new Error(`penanda rusak: "${out}"`);
  return out.replace(MARK, (_, i: string) => slots[Number(i)]);
}

async function translateMessage(text: string, from: string, to: string) {
  return translateNodes(parseMessage(text).nodes, from, to);
}

// ---------- pesan NestJS: diambil dari kode ----------
// Yang dikenali (harus teks langsung, bukan variabel):
//   __("Teks")   { message: "Teks" }   .with("status", "Teks")   .message("Teks")
//   .flash(http, "Teks")   .withErrors({ email: "Teks" })   abort(403, "Teks")
//   new NotFoundException("Teks") dan exception lain
const isText = (s: string) => /\p{L}/u.test(s) && !s.startsWith('/');

/** Teks langsung, juga di dalam `a ? "x" : "y"` dan `a ?? "x"` */
function literals(node: ts.Node | undefined): string[] {
  if (!node) return [];
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    return [node.text];
  if (ts.isParenthesizedExpression(node)) return literals(node.expression);
  if (ts.isConditionalExpression(node))
    return [...literals(node.whenTrue), ...literals(node.whenFalse)];
  if (
    ts.isBinaryExpression(node) &&
    [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken].includes(
      node.operatorToken.kind,
    )
  )
    return [...literals(node.left), ...literals(node.right)];
  return [];
}

function textsIn(file: string, code: string): string[] {
  const found: string[] = [];
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const warn = (node: ts.Node) => {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart());
    console.warn(
      `[i18n] ${path.relative(root, file)}:${line + 1}: isi __() harus teks langsung. Untuk nilai yang berubah pakai __("Halo, {nama}", { nama })`,
    );
  };
  const visit = (node: ts.Node) => {
    if (ts.isPropertyAssignment(node) && node.name.getText() === 'message')
      found.push(...literals(node.initializer));
    if (
      ts.isNewExpression(node) &&
      /Exception$/.test(node.expression.getText())
    )
      for (const arg of node.arguments ?? []) found.push(...literals(arg));
    if (ts.isCallExpression(node)) {
      const { expression: callee, arguments: args } = node;
      const name = ts.isPropertyAccessExpression(callee)
        ? `.${callee.name.text}`
        : callee.getText();
      if (name === '__') {
        const texts = literals(args[0]);
        if (!texts.length && !file.includes("i18n")) warn(node);
        found.push(...texts);
      } else if (name === 'abort' || name === '.with' || name === '.flash')
        found.push(...literals(args[1]));
      else if (name === '.message') found.push(...literals(args[0]));
      else if (
        name === '.withErrors' &&
        args[0] &&
        ts.isObjectLiteralExpression(args[0])
      )
        for (const item of args[0].properties)
          if (ts.isPropertyAssignment(item))
            found.push(...literals(item.initializer));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found.filter(isText);
}

async function serverTexts(): Promise<FlatMessages> {
  const entries = await readdir(path.join(root, 'src'), {
    recursive: true,
    withFileTypes: true,
  });
  const texts = new Set<string>();
  for (const entry of entries) {
    if (!entry.isFile() || !/(?<!\.d|\.spec)\.ts$/.test(entry.name)) continue;
    const file = path.join(entry.parentPath, entry.name);
    for (const text of textsIn(file, await readFile(file, 'utf8')))
      texts.add(text);
  }
  return Object.fromEntries([...texts].sort().map((text) => [text, text]));
}

// ---------- sinkronkan terjemahan ----------
interface Job {
  label: string;
  locale: string;
  source: FlatMessages;
  file: string;
  read: (json: Messages) => FlatMessages;
  write: (texts: FlatMessages, order: string[]) => Messages;
}

/** Mengembalikan jumlah teks yang gagal diterjemahkan. */
async function translateFile(job: Job, lock: Lock): Promise<number> {
  const { label, locale, source, file } = job;
  const existing = job.read(await readJson<Messages>(file, {}));
  const hashes = lock[label] ?? {};
  const order = Object.keys(source);
  const next: FlatMessages = {};
  const nextHashes: Record<string, string> = {};
  const todo: string[] = [];

  for (const key of order) {
    const hash = sha(source[key]);
    if (key in existing && [hash, undefined].includes(hashes[key])) {
      next[key] = existing[key]; // sudah ada, atau diisi manual
      nextHashes[key] = hash;
    } else todo.push(key);
  }

  let failed = 0;
  for (let i = 0; i < todo.length; i += 5) {
    const batch = todo.slice(i, i + 5);
    const reasons = await Promise.all(
      batch.map(async (key) => {
        try {
          next[key] = await translateMessage(source[key], SOURCE, locale);
          nextHashes[key] = sha(source[key]);
          return null;
        } catch (error) {
          if (key in existing) {
            next[key] = existing[key]; // pertahankan yang lama, coba lagi nanti
            if (hashes[key]) nextHashes[key] = hashes[key];
          }
          return error instanceof Error ? error.message : String(error);
        }
      }),
    );
    const errors = reasons.filter((reason) => reason !== null);
    failed += errors.length;
    if (errors.length === batch.length) {
      // semuanya gagal: internet atau penerjemah sedang tidak bisa dipakai
      for (const key of todo.slice(i + 5)) {
        failed++;
        if (!(key in existing)) continue;
        next[key] = existing[key];
        if (hashes[key]) nextHashes[key] = hashes[key];
      }
      console.warn(`[i18n] ${label}: penerjemah gagal (${errors[0]})`);
      break;
    }
  }

  await writeJson(file, job.write(next, order));
  lock[label] = nextHashes;
  const removed = Object.keys(existing).filter((key) => !(key in source));
  if (todo.length || removed.length)
    console.log(
      `[i18n] ${label}: ${todo.length - failed} diterjemahkan, ${removed.length} dihapus, ${failed} gagal`,
    );
  return failed;
}

/** Hanya menulis kalau isinya berubah, supaya --watch dan Vite tidak terpicu sia-sia. */
async function writeJson(file: string, value: unknown) {
  const text = `${JSON.stringify(value, null, 2)}\n`;
  if (existsSync(file) && (await readFile(file, 'utf8')) === text) return;
  await writeFile(file, text);
}

async function sync(): Promise<number> {
  await mkdir(serverDir, { recursive: true });
  const pages = flatten(
    await readJson<Messages>(path.join(langDir, `${SOURCE}.json`), {}),
  );
  const server = await serverTexts();
  const lock = await readJson<Lock>(lockFile, {});
  let failed = 0;

  for (const locale of targets) {
    failed += await translateFile(
      {
        label: locale,
        locale,
        source: pages,
        file: path.join(langDir, `${locale}.json`),
        read: (json) => flatten(json),
        write: unflatten,
      },
      lock,
    );
    failed += await translateFile(
      {
        label: `server/${locale}`,
        locale,
        source: server,
        file: path.join(serverDir, `${locale}.json`),
        read: (json) => json as FlatMessages,
        write: (texts, order) =>
          Object.fromEntries(
            order.filter((key) => key in texts).map((key) => [key, texts[key]]),
          ),
      },
      lock,
    );
  }
  await writeJson(lockFile, lock);
  if (failed)
    console.warn(
      `[i18n] ${failed} teks belum diterjemahkan; sementara tampil dalam bahasa Indonesia.`,
    );
  else
    console.log(
      `[i18n] ${[SOURCE, ...targets].join(', ')} lengkap: ${Object.keys(pages).length} teks halaman, ${Object.keys(server).length} pesan server`,
    );
  return failed;
}

const failed = await sync();
if (process.argv.includes('--watch')) {
  let timer: NodeJS.Timeout | undefined;
  let running = Promise.resolve();
  const changed = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      running = running
        .then(sync)
        .then(() => undefined)
        .catch((error: unknown) => console.warn(`[i18n] ${String(error)}`)); // JSON setengah ditulis
    }, 300);
  };
  watch(path.join(root, 'src'), { recursive: true }, (_, name) => {
    if (name?.endsWith('.ts')) changed();
  });
  watch(langDir, (_, name) => {
    if (name === `${SOURCE}.json`) changed();
  });
} else if (failed && strict) process.exit(1);
