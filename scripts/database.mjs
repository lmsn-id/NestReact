import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { mysqlConnection } from './mysql.mjs';

const TABLE_DIR = 'src/database/migration';
const TYPES_FILE = 'src/infrastructure/database/database.types.ts';

const DRIVERS = {
  sqlite: {
    core: 'sqlite-core',
    table: 'sqliteTable',
    imports: 'integer, sqliteTable, text',
    id: "integer('id').primaryKey({ autoIncrement: true })",
    example: "// name: text('name').notNull(),",
    type: ['BetterSQLite3Database', 'better-sqlite3'],
  },
  mysql: {
    core: 'mysql-core',
    table: 'mysqlTable',
    imports: 'int, mysqlTable, varchar',
    id: "int('id').primaryKey().autoincrement()",
    example: "// name: varchar('name', { length: 255 }).notNull(),",
    type: ['MySql2Database', 'mysql2'],
  },
  pgsql: {
    core: 'pg-core',
    table: 'pgTable',
    imports: 'integer, pgTable, varchar',
    id: "integer('id').primaryKey().generatedAlwaysAsIdentity()",
    example: "// name: varchar('name', { length: 255 }).notNull(),",
    type: ['NodePgDatabase', 'node-postgres'],
  },
};

const connection = process.env.DB_CONNECTION;
if (!Object.hasOwn(DRIVERS, connection ?? '')) {
  fail('DB_CONNECTION di .env harus sqlite, mysql, atau pgsql.');
}
const driver = DRIVERS[connection];
const OUT_DIR = `drizzle/${connection}`;

function fail(message) {
  console.error(message);
  process.exit(1);
}

// tipe `Database` mengikuti driver yang dipilih di .env
function syncTypes() {
  const [type, path] = driver.type;
  writeFileSync(
    TYPES_FILE,
    `// dibuat otomatis oleh scripts/database.mjs, jangan diedit\n` +
      `import type { ${type} } from 'drizzle-orm/${path}';\n\n` +
      `export type Database = ${type};\n` +
      `export const DATABASE = Symbol('DATABASE');\n`,
  );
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
    `import { ${driver.imports} } from 'drizzle-orm/${driver.core}';\n\n` +
      `export const ${variable} = ${driver.table}('${name}', {\n` +
      `  id: ${driver.id},\n` +
      `  ${driver.example}\n` +
      `});\n`,
  );
  console.log(`dibuat ${file} (${connection})`);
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
  if (connection === 'sqlite') return; // file sqlite dibuat otomatis

  const name = process.env.DB_DATABASE ?? '';
  if (!/^[A-Za-z0-9_-]+$/.test(name)) {
    fail('DB_DATABASE kosong atau berisi karakter yang tidak didukung.');
  }
  const server = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || (connection === 'mysql' ? 3306 : 5432)),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD || undefined,
  };

  let client;
  try {
    if (connection === 'mysql') {
      const mysql = await import('mysql2/promise');
      client = await mysql.createConnection(mysqlConnection());
      const [rows] = await client.query(
        'SELECT 1 FROM information_schema.schemata WHERE schema_name = ?',
        [name],
      );
      if (rows.length) return;
      if (await confirm(`Database "${name}" belum ada. Buat sekarang? (y/N) `)) {
        await client.query(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4`);
        return console.log(`database ${name} dibuat`);
      }
    } else {
      const { default: pg } = await import('pg');
      // konek ke database bawaan "postgres" untuk mengecek
      client = new pg.Client({ ...server, database: 'postgres' });
      await client.connect();
      const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
      if (rowCount) return;
      if (await confirm(`Database "${name}" belum ada. Buat sekarang? (y/N) `)) {
        await client.query(`CREATE DATABASE "${name}"`);
        return console.log(`database ${name} dibuat`);
      }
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

  const wrong = readdirSync(TABLE_DIR)
    .filter((f) => f.endsWith('.ts'))
    .filter((f) => {
      const code = readFileSync(join(TABLE_DIR, f), 'utf8');
      return Object.values(DRIVERS).some((d) => d !== driver && code.includes(`drizzle-orm/${d.core}`));
    });
  if (wrong.length) fail(`File ini bukan untuk ${connection}: ${wrong.join(', ')}`);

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

  const applied =
    connection === 'mysql'
      ? spawnSync('node', ['scripts/deploy.mjs'], { stdio: 'inherit' }).status === 0
      : drizzleKit('migrate');
  if (!applied) fail('Migrasi gagal.');
}

const [command, name] = process.argv.slice(2);
if (command === 'generate') {
  syncTypes();
  generate(name);
} else if (command === 'migrate') {
  syncTypes();
  await migrate();
} else {
  fail('Perintah: pnpm db:generate <tabel> | pnpm db:migrate');
}