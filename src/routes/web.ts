import { DashboardController } from '~/modules/dashboard/dashboard.controller.js';
import { ProfileController } from '~/modules/profile/profile.controller.js';
import { Route, view } from '~/support/route/index.js';

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Semua halaman aplikasi didaftarkan di sini. view('home') menampilkan
| resources/js/pages/Home.tsx. Contoh lengkap: src/routes/README.md
|
*/

Route.get('/', () => {
  return view('home'); // resources/js/pages/Home.tsx
});

Route.middleware(['auth', 'verified']).group(() => {
  Route.get('/dashboard', [DashboardController, 'index']).name('dashboard');
  Route.delete('/dashboard/sessions', [DashboardController, 'destroyOthers']).name('sessions.destroyOthers');
  Route.delete('/dashboard/sessions/{id}', [DashboardController, 'destroy']).name('sessions.destroy');
});

Route.middleware('auth').group(() => {
  Route.get('/profile', [ProfileController, 'edit']).name('profile.edit');
  Route.patch('/profile', [ProfileController, 'update']).name('profile.update');
  Route.put('/profile/password', [ProfileController, 'updatePassword']).name('password.update');
  Route.delete('/profile', [ProfileController, 'destroy']).name('profile.destroy');
});
