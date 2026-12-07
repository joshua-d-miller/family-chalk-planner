/*
===============================================================================
 Family Chalk Planner | Tests | e2e/stickers.spec.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     Kids' stickers on real screens: a photo of a drawing (drawn here in
     code: a sheet of paper on a table, a crayon sun with a pen outline)
     made into a sticker in ⭐ Pictures and placed; the family screen's
     kept straight away; what a kid's tablet sends waits for a grown-up;
     a grown-up's ⋯ menu; and the photo never leaves the tablet.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import { expect, test, thisMonth } from './fixtures.ts';
import type { Page } from '@playwright/test';

// a photo of a kid's drawing: a sheet on a wooden table, a yellow crayon sun with a black pen outline and face
async function drawingPhoto(page: Page) {
  const url = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 900;
    const g = c.getContext('2d')!;
    g.fillStyle = '#6b4a32';
    g.fillRect(0, 0, 1200, 900);
    g.fillStyle = '#f4f2ec';
    g.beginPath();
    g.moveTo(170, 110);
    g.lineTo(1040, 140);
    g.lineTo(1010, 800);
    g.lineTo(150, 770);
    g.closePath();
    g.fill();
    g.fillStyle = '#f3cf3a';
    g.beginPath();
    g.arc(600, 450, 170, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#222';
    g.lineWidth = 9;
    g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(600 + Math.cos(a) * 200, 450 + Math.sin(a) * 200);
      g.lineTo(600 + Math.cos(a) * 270, 450 + Math.sin(a) * 270);
      g.stroke();
    }
    g.beginPath();
    g.arc(600, 470, 80, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    for (const x of [545, 655]) {
      g.beginPath();
      g.arc(x, 400, 14, 0, Math.PI * 2);
      g.fillStyle = '#222';
      g.fill();
    }
    return c.toDataURL('image/png');
  });
  return Buffer.from(url.split(',')[1], 'base64');
}

// ⭐ Pictures → 🖍️ Kids' drawings → 📷: the photo, the corners, a name, kept
async function makeSticker(t: Page, name: string, keep = 'Keep it') {
  await t.locator('#picturesBtn, #stampsBtn').first().click();
  const lib = t.locator('#libSheet');
  await expect(lib.locator('.clipq')).toBeVisible();
  await t.waitForTimeout(400); // (the sheet opening)
  await lib.locator('#pack-kids').click();
  await lib.locator('#smOpen').click();
  const sm = t.locator('#stickerSheet');
  await sm
    .locator('#smFile')
    .setInputFiles({ name: 'drawing.png', mimeType: 'image/png', buffer: await drawingPhoto(t) });
  await sm.locator('#smNext').click();
  await expect(sm.locator('#smSvg path').first()).toBeVisible({ timeout: 10000 });
  await sm.locator('#smName').fill(name);
  await sm.getByRole('button', { name: keep }).click();
  await expect(sm).toBeHidden();
  return lib;
}

test('a grown-up makes a sticker from a drawing, places it, and the wall shows it', async ({ as, board }) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  const t = await as('tablet', { path: '/edit', context: { viewport: { width: 1280, height: 800 } } });
  await t.locator('#drawBtn').click();
  // nothing but the finished sticker goes to the board: no picture upload, no image in any request
  const sent: string[] = [];
  t.on('request', r => {
    if (r.method() !== 'GET')
      sent.push(r.url() + ' ' + (r.headers()['content-type'] || '') + ' ' + (r.postData() || '').length);
  });
  const lib = await makeSticker(t, 'Sunny');
  expect(sent.filter(s => /\/api\/kids\/drawings /.test(s))).toHaveLength(1);
  expect(sent.filter(s => /\/api\/media|image\//.test(s))).toEqual([]);
  const tile = lib.locator('#kidsPack .ktile', { hasText: 'Sunny' });
  await expect(tile).toBeVisible();
  // the sticker: the sun's fill (one shape) under the lines (the outline, rays, face)
  const id = await tile.getAttribute('data-id');
  const svg = await (await board.admin.api(`/api/kids/${id}.svg`)).text();
  expect((svg.match(/<g class="lines".*<\/g>/s)![0].match(/<path /g) || []).length).toBeGreaterThanOrEqual(12);
  await tile.locator('.ctile').click();
  await expect(t.locator('.slate .status')).toContainText('Tap the board where “Sunny” should go');
  const box = (await t.locator('.slate').boundingBox())!;
  await t.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.5);
  await expect(t.locator(`.slate img[src*="/api/kids/${id}"]`)).toHaveCount(1);
  const w = await as('wall');
  const img = w.locator(`.slate img[src*="/api/kids/${id}"]`);
  await expect(img).toHaveCount(1);
  await expect.poll(() => img.evaluate(i => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  expect(t.errors).toEqual([]);
  expect(w.errors).toEqual([]);
  await board.admin.post('/api/art/clear', { ym });
});

test('the board’s own camera opens for a sticker (the screens may use it)', async ({ as, browserName }) => {
  test.skip(browserName !== 'chromium', 'a pretend camera in Chromium only');
  const t = await as('tablet', { path: '/edit', context: { permissions: ['camera'] } });
  await t.locator('#drawBtn').click();
  await t.locator('#stampsBtn').click();
  const lib = t.locator('#libSheet');
  await lib.locator('#pack-kids').click();
  await lib.locator('#smOpen').click();
  const sm = t.locator('#stickerSheet');
  await expect(sm.locator('#smSnap')).toBeVisible();
  await sm.locator('#smSnap').click();
  await expect(sm.locator('#smNext')).toBeVisible(); // on to the corners, with the camera's picture
  expect(t.errors).toEqual([]);
});

test('the family screen’s sticker is kept straight away; it has no ⋯ menu', async ({ as, board }) => {
  const f = await as('family', { context: { viewport: { width: 1280, height: 800 } } });
  await f.locator('#editBtn').click();
  const lib = await makeSticker(f, 'Kitchen sun');
  await expect(lib.locator('#kidsPack .ktile', { hasText: 'Kitchen sun' })).toBeVisible();
  await expect(lib.locator('#kidsPack .kmore')).toHaveCount(0);
  const all = (await (await board.admin.api('/api/kids/drawings')).json()).drawings;
  expect(all.find((d: { name: string }) => d.name === 'Kitchen sun').status).toBe('kept');
  expect(f.errors).toEqual([]);
});

test('what a kid’s tablet sends waits, with a badge for a grown-up; then the ⋯ menu', async ({ as, board }) => {
  await board.admin.post('/api/chores/people', {
    people: [
      { id: 'mom', name: 'Mom' },
      { id: 'k1', name: 'Theo', kid: true }
    ]
  });
  const kid = await as('kid:k1');
  const sent = await kid.evaluate(() =>
    fetch('api/kids/drawings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
      body: JSON.stringify({ name: 'Moon buggy', width: 100, height: 60, fill: 'M10 10 L90 10 L90 50 Z', lines: '' })
    }).then(r => r.json())
  );
  expect(sent.status).toBe('waiting');
  const t = await as('tablet', { path: '/edit', context: { viewport: { width: 1280, height: 800 } } });
  await t.locator('#drawBtn').click();
  await t.locator('#stampsBtn').click();
  const lib = t.locator('#libSheet');
  await expect(lib.locator('#pack-kids')).toContainText('1 waiting for you');
  await lib.locator('#pack-kids').click();
  const row = lib.locator('#kidsWaiting .kask', { hasText: 'Moon buggy' });
  await expect(row).toContainText('Theo');
  await row.getByRole('button', { name: 'Put it on the board' }).click();
  const tile = lib.locator('#kidsPack .ktile', { hasText: 'Moon buggy' });
  await expect(tile).toBeVisible();
  await expect(lib.locator('#kidsWaiting')).toHaveCount(0);
  // ⋯ Rename
  t.removeAllListeners('dialog');
  t.once('dialog', d => d.accept('Big buggy'));
  await tile.locator('.kmore').click();
  await tile.getByRole('menuitem', { name: 'Rename' }).click();
  const big = lib.locator('#kidsPack .ktile', { hasText: 'Big buggy' });
  await expect(big).toBeVisible();
  // ⋯ Just for them: off the board, still kept for Theo
  await big.locator('.kmore').click();
  await big.getByRole('menuitem', { name: 'Just for them' }).click();
  await expect(lib.locator('#kidsTheirs .ktile', { hasText: 'Big buggy' })).toBeVisible();
  // ⋯ Delete, asked once
  let asked = '';
  t.once('dialog', d => ((asked = d.message()), d.accept()));
  const theirs = lib.locator('#kidsTheirs .ktile', { hasText: 'Big buggy' });
  await theirs.locator('.kmore').click();
  await theirs.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(lib.locator('.ktile', { hasText: 'Big buggy' })).toHaveCount(0);
  expect(asked).toBe('Delete Big buggy for good? It can’t be brought back, except from a backup');
  expect(t.errors).toEqual([]);
});

// a kept sticker, made by a grown-up through the board's own address
async function kept(board: { admin: { post: (p: string, b: unknown) => Promise<Response> } }, name: string) {
  const r = await board.admin.post('/api/kids/drawings', {
    name,
    width: 200,
    height: 100,
    fill: 'M10 10 L190 10 L190 90 L10 90 Z',
    lines: 'M20 20 L60 20 L60 80 Z\nM100 20 L180 20 L140 80 Z'
  });
  return (await r.json()).id as string;
}
const place = (board: { admin: { post: (p: string, b: unknown) => Promise<Response> } }, ym: string, id: string) => {
  const src = `/api/kids/${id}.svg`;
  return board.admin.post('/api/art/bulk', { ym, items: [{ k: 'g', x: 500, y: 300, w: 192, h: 96, src, still: src }] });
};

test('a sticker reads on a light board, its white chalk drawn dark', async ({ as, board }) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  const id = await kept(board, 'Light board kite');
  await place(board, ym, id);
  await board.admin.post('/api/theme', { p: 'classic', o: {}, s: 'white' });
  try {
    const w = await as('wall');
    const img = w.locator(`.slate img[src*="/api/kids/${id}"]`);
    await expect(img).toHaveAttribute('src', new RegExp(`/api/kids/${id}--[0-9a-f]{6}\\.svg`));
    const svg = await img.evaluate(async e => (await fetch((e as HTMLImageElement).src)).text());
    expect(svg).not.toContain('#EDEAE0');
    expect(w.errors).toEqual([]);
  } finally {
    await board.admin.post('/api/theme', { p: 'classic', o: {} });
    await board.admin.post('/api/art/clear', { ym });
  }
});

test('a new sticker draws itself in on the wall watching, and is just there after a reload', async ({ as, board }) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  const id = await kept(board, 'Draw-in dragon');
  const w = await as('wall');
  await w.waitForTimeout(2000); // (the month settled on the wall)
  await place(board, ym, id);
  const drawing = w.locator('.slate .gifLayer .drawin');
  await expect(drawing).toHaveCount(1);
  expect(await drawing.locator('path').count()).toBe(3);
  // then the picture as usual
  await expect(drawing).toHaveCount(0, { timeout: 8000 });
  await expect(w.locator(`.slate img[src*="/api/kids/${id}"]`)).toHaveCount(1);
  await w.reload();
  await expect(w.locator(`.slate img[src*="/api/kids/${id}"]`)).toHaveCount(1);
  await w.waitForTimeout(500);
  await expect(w.locator('.slate .drawin')).toHaveCount(0);
  expect(w.errors).toEqual([]);
  await board.admin.post('/api/art/clear', { ym });
});

test('a sticker set Just for them, or deleted, leaves an empty spot on the board', async ({ as, board }) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  const a = await kept(board, 'Spot one');
  const b = await kept(board, 'Spot two');
  await place(board, ym, a);
  await place(board, ym, b);
  await board.admin.post(`/api/kids/drawings/${a}/status`, { status: 'kid' });
  await board.admin.post(`/api/kids/drawings/${b}/delete`, {});
  const w = await as('wall');
  for (const id of [a, b]) {
    const img = w.locator(`.slate img[src*="/api/kids/${id}"]`);
    await expect(img).toHaveCount(1);
    await expect(img).toHaveCSS('visibility', 'hidden');
  }
  expect(w.errors).toEqual([]);
  await board.admin.post('/api/art/clear', { ym });
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// A kid's tablet: 📷 Make a sticker, and 🖍️ My stickers
const kidsHere = (board: { admin: { post: (p: string, b: unknown) => Promise<Response> } }) =>
  board.admin.post('/api/chores/people', {
    people: [
      { id: 'mom', name: 'Mom' },
      { id: 'k1', name: 'Theo', kid: true },
      { id: 'k2', name: 'Ada', kid: true }
    ]
  });

test('a kid makes a sticker: it waits for a grown-up, and shows in My stickers', async ({ as, board }) => {
  await kidsHere(board);
  const kid = await as('kid:k1', { context: { viewport: { width: 1280, height: 800 } } });
  await kid.getByRole('button', { name: '📷 Make a sticker' }).click();
  const sm = kid.locator('#stickerSheet');
  await sm
    .locator('#smFile')
    .setInputFiles({ name: 'drawing.png', mimeType: 'image/png', buffer: await drawingPhoto(kid) });
  await sm.locator('#smNext').click();
  await expect(sm.locator('#smSvg path').first()).toBeVisible({ timeout: 10000 });
  await expect(sm.locator('#smWhose')).toHaveCount(0); // it's theirs
  await sm.locator('#smName').fill('Theo’s tiger');
  await sm.getByRole('button', { name: 'Send it to a grown-up' }).click();
  await expect(sm).toBeHidden();
  await kid.getByRole('button', { name: '🖍️ My stickers' }).click();
  const tile = kid.locator('#myStickers .mytile', { hasText: 'Theo’s tiger' });
  await expect(tile).toBeVisible();
  await expect(tile).toContainText('Waiting for a grown-up');
  await expect.poll(() => tile.locator('img').evaluate(i => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const all = (await (await board.admin.api('/api/kids/drawings')).json()).drawings;
  const d = all.find((x: { name: string }) => x.name === 'Theo’s tiger');
  expect([d.status, d.kid_id]).toEqual(['waiting', 'k1']);
  expect(kid.errors).toEqual([]);
});

test('a kid sees only their own stickers', async ({ as, board }) => {
  await kidsHere(board);
  await board.admin.post('/api/kids/drawings', {
    name: 'Ada’s cat',
    kid_id: 'k2',
    width: 100,
    height: 60,
    fill: 'M10 10 L90 10 L90 50 Z',
    lines: ''
  });
  await board.admin.post('/api/kids/drawings', {
    name: 'Theo’s dog',
    kid_id: 'k1',
    width: 100,
    height: 60,
    fill: 'M10 10 L90 10 L90 50 Z',
    lines: ''
  });
  const kid = await as('kid:k1', { path: '/stickers' });
  await expect(kid.locator('#myStickers .mytile', { hasText: 'Theo’s dog' })).toBeVisible();
  await expect(kid.locator('#myStickers .mytile', { hasText: 'Theo’s dog' })).not.toContainText('Waiting');
  await expect(kid.locator('#myStickers')).not.toContainText('Ada’s cat');
  expect(kid.errors).toEqual([]);
});

test('a kid deletes one of theirs only after saying yes twice', async ({ as, board }) => {
  await kidsHere(board);
  await board.admin.post('/api/kids/drawings', {
    name: 'Theo’s boat',
    kid_id: 'k1',
    width: 100,
    height: 60,
    fill: 'M10 10 L90 10 L90 50 Z',
    lines: ''
  });
  const kid = await as('kid:k1', { path: '/stickers' });
  const tile = kid.locator('#myStickers .mytile', { hasText: 'Theo’s boat' });
  const ask = kid.locator('#myAsk');
  // Delete, then Keep it: still there
  await tile.getByRole('button', { name: 'Delete' }).click();
  await expect(ask).toContainText('Delete your Theo’s boat?');
  await expect(ask.locator('button')).toHaveText(['Keep it', 'Delete']);
  await ask.getByRole('button', { name: 'Keep it' }).click();
  await expect(ask).toHaveCount(0);
  // Delete, then No at the second question (the buttons swapped round)
  await tile.getByRole('button', { name: 'Delete' }).click();
  await ask.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(ask).toContainText('Are you really sure? It’ll be gone for good');
  await expect(ask.locator('button')).toHaveText(['Delete it for good', 'No, keep it']);
  await ask.getByRole('button', { name: 'No, keep it' }).click();
  await expect(tile).toBeVisible();
  // yes, twice: gone
  await tile.getByRole('button', { name: 'Delete' }).click();
  await ask.getByRole('button', { name: 'Delete', exact: true }).click();
  await ask.getByRole('button', { name: 'Delete it for good' }).click();
  await expect(tile).toHaveCount(0);
  const all = (await (await board.admin.api('/api/kids/drawings')).json()).drawings;
  expect(all.some((x: { name: string }) => x.name === 'Theo’s boat')).toBe(false);
  expect(kid.errors).toEqual([]);
});

test('with Kids’ stickers off, a kid’s tablet shows neither button', async ({ as, board }) => {
  await kidsHere(board);
  const kid = await as('kid:k1', { context: { viewport: { width: 1280, height: 800 } } });
  await expect(kid.getByRole('button', { name: '📷 Make a sticker' })).toBeVisible();
  // the board's answer with the switch off (turning it off for real restarts the board: test/kids.test.ts)
  await kid.route('**/api/kids/drawings', async r =>
    r.fulfill({ json: { ...(await (await r.fetch()).json()), on: false } })
  );
  // (the board's answer has come, so the buttons had their chance to show)
  await Promise.all([kid.waitForResponse(r => r.url().includes('/api/kids/drawings')), kid.reload()]);
  await expect(kid.getByText('Theo’s chores')).toBeVisible();
  await expect(kid.getByRole('button', { name: '📷 Make a sticker' })).toHaveCount(0);
  await expect(kid.getByRole('button', { name: '🖍️ My stickers' })).toHaveCount(0);
  expect(kid.errors).toEqual([]);
});

test('a wall that’s open hides a sticker as soon as it’s taken off the board, and shows it when it’s put back', async ({
  as,
  board
}) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  const id = await kept(board, 'Wall watcher');
  await place(board, ym, id);
  const w = await as('wall');
  const img = w.locator(`.slate img[src*="/api/kids/${id}"]`);
  await expect.poll(() => img.evaluate(i => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(img).not.toHaveCSS('visibility', 'hidden');
  await board.admin.post(`/api/kids/drawings/${id}/status`, { status: 'kid' });
  await expect(img).toHaveCSS('visibility', 'hidden');
  await board.admin.post(`/api/kids/drawings/${id}/status`, { status: 'kept' });
  await expect(img).not.toHaveCSS('visibility', 'hidden');
  await expect.poll(() => img.evaluate(i => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  expect(w.errors).toEqual([]);
  await board.admin.post('/api/art/clear', { ym });
});

test('a grown-up sees on ⭐ Pictures itself that a kid’s sticker is waiting', async ({ as, board }) => {
  await kidsHere(board);
  const t = await as('tablet', { path: '/edit', context: { viewport: { width: 1280, height: 800 } } });
  const f = await as('family', { context: { viewport: { width: 1280, height: 800 } } });
  const n = (await (await board.admin.api('/api/kids/drawings')).json()).drawings.filter(
    (d: { status: string }) => d.status === 'waiting'
  ).length;
  const kid = await as('kid:k1');
  await kid.evaluate(() =>
    fetch('api/kids/drawings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
      body: JSON.stringify({ name: 'Badge bug', width: 100, height: 60, fill: 'M10 10 L90 10 L90 50 Z', lines: '' })
    })
  );
  await expect(t.locator('#picturesBtn .kcount')).toHaveText(String(n + 1));
  await t.locator('#drawBtn').click();
  await expect(t.locator('#stampsBtn .kcount')).toHaveText(String(n + 1));
  await expect(f.locator('#picturesBtn')).toBeVisible();
  await expect(f.locator('.kcount')).toHaveCount(0); // the family screen doesn't decide
  expect(t.errors).toEqual([]);
});
