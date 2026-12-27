import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { createConnection } from 'mysql2/promise';
import { mysqlConnection } from './mysql.mjs';

const TABLE_DIR = 'src/database/migration';

const OUT_DIR = 'drizzle/mysql';

if (process.env.DB_CONNECTION !== 'mysql') {
  fail('DB_CONNECTION di .env harus mysql.');
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function generate(name) {
  if (!/^[a-z][a-z0-9_]*$/.test(name ?? '')) {
    fail('Pakai: pnpm db:generate nama_tabel (huruf kecil, angka, _)');
  }
  const file = join(TABLE_DIR, `${name}.ts`);
  if (existsSync(file)) fail(`${file} sudah ada.`);
  const variable = name.replace(/_(\w)/g, (_, c) => c.toUpperCase());

  mkdirSync(TABLE_DIR, { recursive: true });
  writeFileSync(
    file,
    `import { int, mysqlTable, varchar } from 'drizzle-orm/mysql-core';\n\n` +
      `export const ${variable} = mysqlTable('${name}', {\n` +
      `  id: int('id').primaryKey().autoincrement(),\n` +
      `  // name: varchar('name', { length: 255 }).notNull(),\n` +
      `});\n`,
  );
  console.log(`dibuat ${file}`);
}

function drizzleKit(command) {
  const result = spawnSync(`pnpm exec drizzle-kit ${command}`, { stdio: 'inherit', shell: true });
  return result.status === 0;
}

// Drizzle 1.0: tiap migrasi berupa folder berisi migration.sql
const sqlFiles = () =>
  existsSync(OUT_DIR)
    ? readdirSync(OUT_DIR, { recursive: true }).filter((f) => f.endsWith('.sql'))
    : [];

// seperti Laravel: tawarkan membuat database kalau belum ada
async function ensureDatabase() {
  const name = process.env.DB_DATABASE ?? '';
  if (!/^[A-Za-z0-9_-]+$/.test(name)) {
    fail('DB_DATABASE kosong atau berisi karakter yang tidak didukung.');
  }

  let client;
  try {
    client = await createConnection(mysqlConnection());
    const [rows] = await client.query(
      'SELECT 1 FROM information_schema.schemata WHERE schema_name = ?',
      [name],
    );
    if (rows.length) return;
    if (await confirm(`Database "${name}" belum ada. Buat sekarang? (y/N) `)) {
      await client.query(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4`);
      return console.log(`database ${name} dibuat`);
    }
    fail('Dibatalkan. Database tidak dibuat.');
  } catch (error) {
    fail(`Tidak bisa menyiapkan database: ${error.message || error.code}`);
  } finally {
    await client?.end();
  }
}

async function confirm(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(question);
  rl.close();
  return answer.trim().toLowerCase() === 'y';
}

async function migrate() {
  await ensureDatabase();

  // simpan kondisi lama supaya bisa dibatalkan
  const backup = mkdtempSync(join(tmpdir(), 'migrate-'));
  const hadOut = existsSync(OUT_DIR);
  if (hadOut) cpSync(OUT_DIR, backup, { recursive: true });
  const restore = () => {
    rmSync(OUT_DIR, { recursive: true, force: true });
    if (hadOut) cpSync(backup, OUT_DIR, { recursive: true });
  };

  const before = sqlFiles();
  // drizzle-kit sendiri bertanya kalau ada kolom/tabel yang mungkin diganti nama
  if (!drizzleKit('generate')) {
    restore();
    fail('Gagal membuat migrasi.');
  }

  const created = sqlFiles().filter((f) => !before.includes(f));
  if (created.length) {
    console.log('\nPerubahan yang akan diterapkan:\n');
    for (const file of created) {
      const sql = readFileSync(join(OUT_DIR, file), 'utf8').replaceAll('--> statement-breakpoint', '');
      console.log(sql.trim(), '\n');
      if (/\bDROP\b/i.test(sql)) console.log('PERHATIAN: ada DROP, data bisa hilang.\n');
    }

    if (!(await confirm('Terapkan perubahan ini? (y/N) '))) {
      restore();
      console.log('Dibatalkan. Database tidak diubah.');
      return;
    }
  }

  const applied = spawnSync('node', ['scripts/deploy.mjs'], { stdio: 'inherit' });
  if (applied.status !== 0) fail('Migrasi gagal.');
}

const [command, name] = process.argv.slice(2);
if (command === 'generate') {
  generate(name);
} else if (command === 'migrate') {
  await migrate();
} else {
  fail('Perintah: pnpm db:generate <tabel> | pnpm db:migrate');
}
