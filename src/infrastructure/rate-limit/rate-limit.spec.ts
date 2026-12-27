import { MemoryRateLimitStore } from './memory.store.js';

describe('MemoryRateLimitStore', () => {
  beforeEach(() => vi.useFakeTimers({ now: 0 }));
  afterEach(() => vi.useRealTimers());

  it('sliding: terkunci penuh sejak percobaan terakhir yang boleh', async () => {
    const store = new MemoryRateLimitStore();
    const rule = { max: 3, seconds: 60, sliding: true };
    for (let i = 0; i < 3; i++) {
      vi.setSystemTime(i * 10_000);
      expect((await store.hit('a', rule)).allowed).toBe(true);
    }
    expect(await store.hit('a', rule)).toEqual({
      allowed: false,
      retryAfter: 60,
    });
    vi.setSystemTime(80_000);
    expect((await store.hit('a', rule)).allowed).toBe(true);
  });

  it('jendela tetap: selesai sejak percobaan pertama', async () => {
    const store = new MemoryRateLimitStore();
    const rule = { max: 1, seconds: 60, sliding: false };
    await store.hit('a', rule);
    vi.setSystemTime(45_000);
    expect(await store.hit('a', rule)).toEqual({
      allowed: false,
      retryAfter: 15,
    });
    expect((await store.hit('b', rule)).allowed).toBe(true);
  });
});
