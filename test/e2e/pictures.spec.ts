/*
===============================================================================
 Family Chalk Planner | Tests | Browser | pictures.spec.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-11-14
 Updated:   2026-12-06

 Purpose:
     The reworked Pictures on a family screen: two taps from the calendar,
     no keyboard popping up, this month's pack first, a search through
     everything (a turkey is the bird), ★ into Favorites for every screen,
     and a picture placed then ready to move or resize.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.17.0    2026-11-14   joshua    New file.
                        claude

 1.5.0     2026-12-06   joshua    A stamp saved into Winter shows there first,
                        claude    as Yours, not in Your designs; ✕ deletes it.
                                  The season doodles: each whole (not blank,
                                  nothing cut off), first in its pack, placed.

                                  A doodle reads on a light board; a picture is
                                  placed while "hide the events?" is asked; a
                                  doodle's name without "dd".
===============================================================================
*/

import { expect, test, thisMonth } from './fixtures.ts';

test('pictures on a family screen: packs, search, favorites, placed and picked', async ({ as, board }) => {
  const fam = await as('family', { context: { viewport: { width: 1280, height: 720 } } });
  // two taps: Edit the calendar, then ⭐ Pictures
  await fam.locator('#editBtn').click();
  await fam.locator('#picturesBtn').click();
  const lib = fam.locator('#libSheet');
  await expect(lib).toBeVisible();
  // the search box doesn't take the focus (no keyboard popping up on a touch screen)
  expect(await fam.evaluate(() => document.activeElement?.className || '')).not.toContain('clipq');
  // Favorites, then the packs; one marked for this month, first after Favorites
  const cards = lib.locator('.packs .pack');
  await expect(cards.first()).toHaveId('pack-fav');
  await expect(cards.nth(1)).toHaveClass(/now/);
  await expect(lib.locator('#pack-gif')).toBeVisible();
  if (process.env.SHOTS) await fam.screenshot({ path: 'test-results/pictures-home.png' });
  // a pack
  await lib.locator('#pack-thanksgiving').click();
  await expect.poll(() => lib.locator('.ptile').count()).toBeGreaterThan(20);
  if (process.env.SHOTS) await fam.screenshot({ path: 'test-results/pictures-pack.png' });
  // search: every picture, the bird first
  await lib.locator('.clipq').fill('turkey');
  await expect(lib.locator('.ptile .ctile img').first()).toHaveAttribute('src', /\/api\/clip\/turkey\.svg/);
  if (process.env.SHOTS) await fam.screenshot({ path: 'test-results/pictures-search.png' });
  // ★ pins it to Favorites, for every screen
  await lib.locator('.ptile').first().locator('.pin').click();
  await expect(lib.locator('.ptile').first().locator('.pin')).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => (await (await board.admin.api('/api/clip/favorites')).json()).items)
    .toContain('turkey');
  await lib.locator('.clipq').fill('');
  await lib.locator('#picBack').click();
  await lib.locator('#pack-fav').click();
  await expect(lib.locator('.ptile .ctile img[src*="/api/clip/turkey"]')).toBeVisible();
  // put it up: tap it, tap the board; it's picked, ready to move or resize
  await lib.locator('.ptile .ctile').first().click();
  await expect(fam.locator('.slate .status')).toContainText('Tap the board');
  await fam.mouse.click(500, 300);
  await expect(fam.locator('.slate img[src*="/api/clip/turkey"]')).toHaveCount(1);
  await expect(fam.locator('.selbar')).toBeVisible();
  if (process.env.SHOTS) await fam.screenshot({ path: 'test-results/pictures-placed.png' });
  // tidy up
  await fam.locator('.selbar').getByRole('button', { name: 'Erase' }).click();
  await board.admin.post('/api/clip/favorites', { id: 'turkey', on: false });
  expect(fam.errors).toEqual([]);
});

test('look on the web: only when asked, a picture from the web placed and kept on the board', async ({ as, board }) => {
  const fam = await as('family', { context: { viewport: { width: 1280, height: 720 } } });
  // Openverse stands in here (the board's own handling of it is in test/webclip.test.ts)
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  const kept = (await (
    await board.admin.api('/api/media', { method: 'POST', body: png, headers: { 'Content-Type': 'image/png' } })
  ).json()) as { src: string };
  const id = 'aaaaaaaa-1111-4111-8111-000000000001';
  let searches = 0;
  await fam.route('**/api/clip/web?*', r => {
    searches++;
    return r.fulfill({ json: { found: [{ id, title: 'Red kite', creator: 'Someone', source: 'x', w: 4, h: 3 }] } });
  });
  await fam.route(`**/api/clip/web/${id}/thumb`, r => r.fulfill({ body: png, contentType: 'image/png' }));
  await fam.route('**/api/clip/web/keep', r => r.fulfill({ json: kept }));
  await fam.locator('#editBtn').click();
  await fam.locator('#picturesBtn').click();
  const lib = fam.locator('#libSheet');
  await lib.locator('.clipq').fill('kite');
  // the board's own pictures first; the web only when asked
  await expect(lib.locator('#webSearch')).toContainText('Look on the web for “kite”');
  expect(searches).toBe(0);
  await lib.locator('#webSearch').click();
  await expect(lib.locator('.webpics .ctile.web')).toHaveCount(1);
  expect(searches).toBe(1);
  if (process.env.SHOTS) await fam.screenshot({ path: 'test-results/pictures-web.png' });
  await lib.locator('.webpics .ctile.web').click();
  await expect(fam.locator('.slate .status')).toContainText('Tap the board');
  await fam.mouse.click(500, 300);
  await expect(fam.locator(`.slate img[src*="${kept.src}"]`)).toHaveCount(1);
  await fam.locator('.selbar').getByRole('button', { name: 'Erase' }).click();
  expect(fam.errors).toEqual([]);
});

test('a stamp saved into a pack shows first there, as Yours, and not in Your designs', async ({ as, board }) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  const t = await as('tablet', { path: '/edit' });
  await t.locator('#drawBtn').click();
  const box = (await t.locator('.slate').boundingBox())!;
  const at = (x: number, y: number) => [box.x + (x / 1252) * box.width, box.y + (y / 642) * box.height] as const;
  await t.locator('#textBtn').click();
  await t.mouse.click(...at(600, 400));
  await t.locator('#tText').fill('Brr!');
  await t.locator('#tSave').click();
  // select it, ★ Save as stamp, into Winter
  await t.locator('#selectBtn').click();
  await t.mouse.click(...at(600, 400));
  await t.locator('.selbar .star').click();
  const sheet = t.locator('#stampSheet');
  await sheet.locator('#sName').fill('Our snow');
  await expect(sheet.locator('#sPack option[value="winter"]')).toHaveCount(1);
  await sheet.locator('#sPack').selectOption('winter');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toBeHidden();
  type Saved = { id: number; name: string; pack: string | null };
  const saved = async () =>
    ((await (await board.admin.api('/api/stamps')).json()) as Saved[]).filter(s => s.name === 'Our snow');
  await expect.poll(async () => (await saved()).map(s => s.pack)).toEqual(['winter']);
  // Winter: Yours first, then the pack's pictures (its doodles first)
  await t.locator('#stampsBtn').click();
  const lib = t.locator('#libSheet');
  await lib.locator('#pack-winter').click();
  const yours = lib.locator('.stamps[data-pack="winter"]');
  await expect(yours.locator('.stamp .nm')).toHaveText(['Our snow']);
  await expect(lib.locator('.ptile .ctile img').first()).toHaveAttribute('src', /\/api\/clip\/dd-winter-snowman/);
  if (process.env.SHOTS) await t.screenshot({ path: 'test-results/pictures-yours.png' });
  // not in Your designs; nor in another pack
  await lib.locator('#picBack').click();
  await lib.locator('#pack-fav').click();
  await expect(lib.locator('.ptile, .empty').first()).toBeVisible();
  await expect(lib.locator('.stamp', { hasText: 'Our snow' })).toHaveCount(0);
  await lib.locator('#picBack').click();
  await lib.locator('#pack-summer').click();
  await expect(lib.locator('.ptile').first()).toBeVisible();
  await expect(lib.locator('.stamps')).toHaveCount(0);
  // a family screen places it but can't remove it: no ✕
  const fam = await as('family', { context: { viewport: { width: 1280, height: 720 } } });
  await fam.locator('#editBtn').click();
  await fam.locator('#picturesBtn').click();
  await fam.locator('#libSheet #pack-winter').click();
  await expect(fam.locator('#libSheet .stamps[data-pack="winter"] .stamp .nm')).toHaveText(['Our snow']);
  await expect(fam.locator('#libSheet .stamp .x')).toHaveCount(0);
  expect(fam.errors).toEqual([]);
  // ✕ deletes it from Winter
  await lib.locator('#picBack').click();
  await lib.locator('#pack-winter').click();
  await yours.getByRole('button', { name: 'Delete stamp Our snow', exact: true }).click();
  await expect(yours).toHaveCount(0);
  await expect.poll(async () => (await saved()).length).toBe(0);
  expect(t.errors).toEqual([]);
  await board.admin.post('/api/art/clear', { ym });
});

test('the season doodles: each one whole, first in its pack, and placed on the board', async ({ as, board }) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  const t = await as('tablet', { path: '/edit' });
  // every doodle, drawn by the browser: it loads, has chalk on it, and nothing touches its edges (cut off)
  const looked = await t.evaluate(async () => {
    const names: string[] = [];
    for (const s of ['winter', 'spring', 'summer', 'fall'])
      names.push(...((await (await fetch('/api/clip/pack/' + s)).json()) as { pictures: string[] }).pictures);
    const out: { n: string; ok: boolean; ink: number; edge: number }[] = [];
    for (const n of names.filter(x => /^dd-(winter|spring|summer|fall)-/.test(x) && x !== 'dd-fall-leaf')) {
      const img = new Image();
      img.src = `/api/clip/${n}.svg`;
      const ok = await img.decode().then(
        () => img.naturalWidth > 0,
        () => false
      );
      const w = 200;
      const h = Math.round((200 * img.naturalHeight) / (img.naturalWidth || 1)) || 200;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0, w, h);
      const px = g.getImageData(0, 0, w, h).data;
      let ink = 0;
      let edge = 0;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
          if (px[(y * w + x) * 4 + 3] > 40) {
            ink++;
            if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge++;
          }
      out.push({ n, ok, ink: ink / (w * h), edge });
    }
    return out;
  });
  expect(looked.length).toBeGreaterThanOrEqual(48);
  expect(looked.filter(l => !l.ok).map(l => l.n)).toEqual([]); // each loads
  expect(looked.filter(l => l.ink < 0.03).map(l => l.n)).toEqual([]); // each has a drawing on it
  expect(looked.filter(l => l.edge).map(l => l.n)).toEqual([]); // none is cut off at its edges
  // each season's pack shows its doodles first, every one loaded
  await t.locator('#drawBtn').click();
  const lib = t.locator('#libSheet');
  await t.locator('#stampsBtn').click();
  for (const s of ['winter', 'spring', 'summer', 'fall']) {
    await lib.locator(`#pack-${s}`).click();
    const first = lib.locator('.ptile .ctile img').first();
    await expect(first).toHaveAttribute('src', new RegExp(`/api/clip/dd-(${s}-|fall-leaf)`));
    const mine = lib.locator(`.ptile .ctile img[src*="/api/clip/dd-${s}-"]`);
    await expect.poll(() => mine.count()).toBeGreaterThanOrEqual(12);
    await expect
      .poll(() =>
        mine.evaluateAll(els =>
          els.every(e => (e as HTMLImageElement).complete && (e as HTMLImageElement).naturalWidth > 0)
        )
      )
      .toBe(true);
    if (s !== 'fall') await lib.locator('#picBack').click();
  }
  // a doodle placed on the board: tap it, tap the board; it's there after a reload
  await lib.locator('.ptile .ctile img[src*="/api/clip/dd-fall-pumpkin"]').click();
  await expect(t.locator('.slate .status')).toContainText('Tap the board where “fall pumpkin” should go'); // (not "dd …")
  const box = (await t.locator('.slate').boundingBox())!;
  await t.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.5);
  await expect(t.locator('.slate img[src*="/api/clip/dd-fall-pumpkin"]')).toHaveCount(1);
  await t.reload();
  await expect(t.locator('.slate img[src*="/api/clip/dd-fall-pumpkin"]')).toHaveCount(1);
  expect(t.errors).toEqual([]);
  await board.admin.post('/api/art/clear', { ym });
});

test('a doodle’s white chalk reads on a light board, and stays white on a dark one', async ({ as, board }) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  const src = '/api/clip/dd-winter-cocoa.svg';
  await board.admin.post('/api/art/bulk', { ym, items: [{ k: 'g', x: 300, y: 300, w: 80, h: 80, src, still: src }] });
  const chalkOf = (w: Awaited<ReturnType<typeof as>>) =>
    w.locator('.slate img[src*="/api/clip/dd-winter-cocoa"]').evaluate(async e => {
      const img = e as HTMLImageElement;
      await img.decode();
      const svg = await (await fetch(img.src)).text();
      return { src: img.getAttribute('src'), loaded: img.naturalWidth > 0, white: svg.includes('#EDEAE0') };
    });
  // the whiteboard: drawn dark, as the board's white chalk lines are there
  await board.admin.post('/api/theme', { p: 'classic', o: {}, s: 'white' });
  let w = await as('wall');
  let c = await chalkOf(w);
  expect(c.src).toMatch(/dd-winter-cocoa--[0-9a-f]{6}\.svg/);
  expect(c.loaded).toBe(true);
  expect(c.white).toBe(false);
  expect(w.errors).toEqual([]);
  await w.context().close();
  // the slate: as drawn
  await board.admin.post('/api/theme', { p: 'classic', o: {} });
  w = await as('wall');
  c = await chalkOf(w);
  expect(c.src).toMatch(/dd-winter-cocoa\.svg/);
  expect(c.white).toBe(true);
  expect(w.errors).toEqual([]);
  await board.admin.post('/api/art/clear', { ym });
});

test('a picture can be placed while the board waits on “hide the events under art?”', async ({ as, board }) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  // a big snowman over a week of events, its question never answered
  const src = '/api/clip/dd-winter-snowman.svg';
  await board.admin.post('/api/art/bulk', { ym, items: [{ k: 'g', x: 340, y: 160, w: 320, h: 320, src, still: src }] });
  const fam = await as('family', { context: { viewport: { width: 1280, height: 720 } } });
  await fam.locator('#editBtn').click();
  await fam.locator('#picturesBtn').click();
  const fl = fam.locator('#libSheet');
  await expect(fl.locator('.clipq')).toBeVisible();
  await fam.waitForTimeout(400); // (the sheet opening)
  await fl.locator('#pack-summer').click();
  await fl.locator('.ptile .ctile img[src*="/api/clip/dd-summer-sailboat."]').first().click();
  await expect(fam.locator('.slate .status')).toContainText('Tap the board where “summer sailboat” should go');
  const box = (await fam.locator('.slate').boundingBox())!;
  await fam.mouse.click(box.x + box.width * 0.85, box.y + box.height * 0.3);
  await expect(fam.locator('.slate img[src*="/api/clip/dd-summer-sailboat"]')).toHaveCount(1);
  // and the question is still asked once it's placed
  await expect(fam.locator('.status.ask[role="alertdialog"]')).toContainText('This covers');
  expect(fam.errors).toEqual([]);
  await board.admin.post('/api/art/clear', { ym });
});
