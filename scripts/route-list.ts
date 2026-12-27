import '../src/routes/web.js';
import { routes } from '../src/support/route/registry.js';

// seperti `php artisan route:list`
const rows = routes.map(
  ({ verbs, uri, nameValue, action, middlewares, isFallback }) => [
    verbs === 'ANY' ? 'ANY' : verbs.join('|'),
    isFallback ? '(fallback)' : uri,
    nameValue ?? '',
    Array.isArray(action) ? `${action[0].name}.${action[1]}` : 'Closure',
    middlewares
      .map((item) => (typeof item === 'string' ? item : item.name))
      .join(', '),
  ],
);
const table = [['METHOD', 'URI', 'NAMA', 'AKSI', 'MIDDLEWARE'], ...rows];
const widths = table[0].map((_, i) =>
  Math.max(...table.map((row) => row[i].length)),
);
for (const row of table) {
  console.log(
    row
      .map((cell, i) => cell.padEnd(widths[i]))
      .join('  ')
      .trimEnd(),
  );
}
