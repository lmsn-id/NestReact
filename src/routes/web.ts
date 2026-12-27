import { Route, view } from '~/support/route/index.js';
import './settings.js'; // route yang memakai controller

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Halaman yang langsung ditampilkan ditulis di sini. view('home') menampilkan
| resources/js/pages/Home.tsx. Contoh lengkap: src/routes/README.md
|
*/

Route.get('/', () => {
  return view('home'); // resources/js/pages/Home.tsx
}).name('home');
