import { routes } from './registry.js';
import { componentOf } from './responses.js';
import { Route } from './route.js';
import { assertReachable, expressPath } from './uri.js';
import { route } from './url.js';

class PhotoController {
  index() {}
  create() {}
  store() {}
  show() {}
  edit() {}
  update() {}
  destroy() {}
}
class ShowReport {
  __invoke() {}
}
const nothing = () => null;
const last = () => routes.at(-1)!;

beforeEach(() => {
  routes.length = 0;
});

describe('Route', () => {
  it('menggabungkan prefix, nama, dan middleware dari grup bersarang', () => {
    Route.middleware('auth')
      .prefix('admin')
      .name('admin.')
      .group(() => {
        Route.prefix('/users/').group(() => {
          Route.get('/{id}', nothing).name('users.show').middleware('verified');
        });
      });
    expect(last().uri).toBe('/admin/users/{id}');
    expect(last().nameValue).toBe('admin.users.show');
    expect(last().middlewares).toEqual(['auth', 'verified']);

    Route.get('/luar', nothing);
    expect(last().uri).toBe('/luar');
    expect(last().middlewares).toEqual([]);
  });

  it('menutup grup walau isinya gagal', () => {
    expect(() =>
      Route.prefix('a').group(() => {
        throw new Error('x');
      }),
    ).toThrow('x');
    Route.get('/b', nothing);
    expect(last().uri).toBe('/b');
  });

  it('menerima nama method di dalam Route.controller()', () => {
    Route.controller(PhotoController).group(() => {
      Route.get('/foto', 'index');
    });
    expect(last().action).toEqual([PhotoController, 'index']);
    expect(() => Route.get('/x', 'index')).toThrow('Route.controller');
    expect(() =>
      Route.controller(PhotoController).group(() => {
        Route.get('/x', 'tidakAda');
      }),
    ).toThrow('does not exist');
  });

  it('menerima controller satu aksi', () => {
    Route.get('/laporan', ShowReport);
    expect(last().action).toEqual([ShowReport, '__invoke']);
  });

  it('membuat tujuh route resource dengan nama seperti Laravel', () => {
    Route.resource('photos', PhotoController);
    expect(
      routes.map((item) => [item.verbs, item.uri, item.nameValue]),
    ).toEqual([
      [['GET'], '/photos', 'photos.index'],
      [['GET'], '/photos/create', 'photos.create'],
      [['POST'], '/photos', 'photos.store'],
      [['GET'], '/photos/{photo}', 'photos.show'],
      [['GET'], '/photos/{photo}/edit', 'photos.edit'],
      [['PUT', 'PATCH'], '/photos/{photo}', 'photos.update'],
      [['DELETE'], '/photos/{photo}', 'photos.destroy'],
    ]);
    expect(() => assertReachable(routes)).not.toThrow();
  });

  it('only, except, dan apiResource', () => {
    Route.resource('a', PhotoController).only(['index', 'show']);
    Route.resource('b', PhotoController).except(['destroy']);
    Route.apiResource('c', PhotoController);
    const names = routes.map((item) => item.nameValue);
    expect(names).toContain('a.show');
    expect(names).not.toContain('a.store');
    expect(names).not.toContain('b.destroy');
    expect(names).not.toContain('c.create');
    expect(names).toContain('c.update');
  });

  it('menolak nama yang sama', () => {
    Route.get('/a', nothing).name('x');
    expect(() => Route.get('/b', nothing).name('x')).toThrow('dua kali');
  });
});

describe('alamat', () => {
  it('mengubah bentuk Laravel ke Express', () => {
    Route.get('/user/{id}/{tab?}', nothing);
    expect(expressPath(last())).toBe('/user/:id{/:tab}');
    Route.get('/cari/{kata}', nothing).where('kata', '.*');
    expect(expressPath(last())).toBe('/cari/*kata');
  });

  it('menolak route yang tidak akan pernah terbuka', () => {
    Route.get('/user/{id}', nothing);
    Route.post('/user/{id}', nothing);
    expect(() => assertReachable(routes)).not.toThrow();
    Route.get('/user/baru', nothing);
    expect(() => assertReachable(routes)).toThrow('/user/baru tertutup');
  });

  it('route() mengisi parameter dan sisanya menjadi query', () => {
    Route.get('/user/{id}/{tab?}', nothing).name('user');
    expect(route('user', { id: 'a/b', q: 1 }, false)).toBe('/user/a%2Fb?q=1');
    expect(route('user', { id: 1, tab: 'foto' }, false)).toBe('/user/1/foto');
    expect(() => route('user')).toThrow('butuh parameter "id"');
    expect(() => route('kosong')).toThrow('not defined');
  });

  it('nama view menjadi nama file', () => {
    expect(componentOf('home')).toBe('Home');
    expect(componentOf('admin.users')).toBe('admin/Users');
    expect(componentOf('auth/VerifyEmail')).toBe('auth/VerifyEmail');
  });
});
