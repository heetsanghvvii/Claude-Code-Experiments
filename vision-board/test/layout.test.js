import test from 'node:test';
import assert from 'node:assert/strict';
import { SIZES, customSize, hit, layout, searchTerms } from '../public/layout.js';
import { GET } from '../api/photos.js';

const shapes = [...Object.values(SIZES), { w: 3000, h: 3000 }, { w: 3000, h: 600 }, { w: 600, h: 3000 }];

test('every size, count and style gives the right number of tiles', () => {
  for (const { w, h } of shapes) for (let n = 4; n <= 20; n++) for (const style of ['grid', 'overlap']) for (const hasWord of [true, false]) {
    const { tiles, word } = layout({ n, w, h, style, seed: n, hasWord });
    assert.equal(tiles.length, n);
    assert.equal(!!word, hasWord);
    for (const t of tiles) assert.ok(t.w > 0 && t.h > 0);
  }
});

test('grid tiles stay on the board and never overlap', () => {
  for (const { w, h } of shapes) for (let n = 4; n <= 20; n++) for (let seed = 0; seed < 5; seed++) {
    const { tiles, word } = layout({ n, w, h, style: 'grid', seed, hasWord: true });
    const all = [...tiles, word];
    all.forEach((a, i) => {
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= w + 0.01 && a.y + a.h <= h + 0.01);
      for (const b of all.slice(i + 1)) assert.ok(a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01);
    });
  }
});

test('custom sizes', () => {
  assert.deepEqual(customSize(16, 9, 'ratio'), { w: 3000, h: 1687, reduced: false });
  assert.deepEqual(customSize(10, 15, 'cm'), { w: 1181, h: 1771, reduced: false });
  const big = customSize(24, 36, 'in');
  assert.ok(big.reduced && big.w * big.h <= 16e6);
  for (const bad of [['', 5, 'px'], [0, 5, 'cm'], [-1, 2, 'ratio'], [1, 9, 'ratio'], [50, 50, 'px']]) assert.equal(customSize(...bad), null);
});

test('search terms drop filler and always have a fallback', () => {
  assert.deepEqual(searchTerms({ cat: 'Health', text: 'I want to run a marathon!' })[0], 'run marathon');
  assert.equal(searchTerms({ cat: 'Money', text: 'Save ₹10 lakh' })[0], 'save money');
  assert.deepEqual(searchTerms({ cat: 'Travel', text: '2027' }), ['travel adventure']);
});

test('hit finds the top tile and respects rotation', () => {
  const tiles = [{ x: 0, y: 0, w: 100, h: 100, rot: 0 }, { x: 50, y: 50, w: 100, h: 20, rot: Math.PI / 2 }];
  assert.equal(hit(tiles, 100, 90), 1);
  assert.equal(hit(tiles, 60, 60), 0);
  assert.equal(hit(tiles, 300, 300), -1);
});

test('photo api', async (t) => {
  const call = (q) => GET(new Request(`http://x/api/photos?q=${q}`));
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; delete process.env.PEXELS_API_KEY; });
  assert.equal((await call('')).status, 400);
  assert.equal((await call('run')).status, 503);
  process.env.PEXELS_API_KEY = 'test';
  globalThis.fetch = async () => new Response('', { status: 429 });
  assert.equal((await call('run')).status, 429);
  globalThis.fetch = async () => { throw new Error('down'); };
  assert.equal((await call('run')).status, 502);
  globalThis.fetch = async () => Response.json({ photos: [{ id: 1, src: { large2x: 'https://images.pexels.com/1' }, photographer: 'A', url: 'https://www.pexels.com/photo/1' }] });
  const ok = await call('run');
  assert.match(ok.headers.get('cache-control'), /s-maxage/);
  assert.deepEqual((await ok.json()).photos[0].by, 'A');
});
