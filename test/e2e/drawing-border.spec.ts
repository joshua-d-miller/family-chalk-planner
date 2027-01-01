/*
===============================================================================
 Family Chalk Planner | Tests | Browser | drawing-border.spec.ts
===============================================================================
 Version:   1.7.1
 Author:    Joshua D. Miller, Colby Way, Claude
 Updated:   2027-01-01

 Purpose:
     Drawing on the board, and a holiday border that moves the art onto
     the (smaller) days.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    Browser tests for the board as each screen
                        claude    sees it (Playwright).
                        colby
                                  Server and tests are all TypeScript (ES
                                  modules).

                                  The new screens take over: /, /edit and
                                  /chores are the React board; the old one
                                  stays at /classic.

 0.16.1    2026-11-11   joshua    The lights and holly borders are there.
                        claude

 1.2.0    2026-11-21   joshua    Fill the screen: art drawn on the taller
                        claude    board lands on the same day everywhere.

 1.4.2    2026-12-01   joshua    The lights' addresses carry the board's
                        claude    version (a redrawn bulb shows after an
                                  update).

 1.4.3    2026-12-01   joshua    Split View: no bulb on the spaces under the
                        claude    week.

 1.7.0     2026-12-23   joshua    🎀 The board decorating itself.
                        claude

 1.7.1     2027-01-01   joshua    A picture is dragged to another day, and
                        claude    made bigger by its corner. The birthday
                                  border is tested on a holiday too.
===============================================================================
*/

import { test, expect, thisMonth } from './fixtures.ts';

const shownYm = page =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#grid [data-date]')][15].dataset.date.slice(0, 7));
const art = async (board, ym) => (await board.admin.api('/api/art?ym=' + ym)).json();
// a point on the board (slate coordinates) -> where it is on the screen
const onScreen = (page, x, y) =>
  page.evaluate(
    ([x, y]) => {
      const s = document.getElementById('slate').getBoundingClientRect(),
        k = s.width / 1252;
      return { x: s.left + x * k, y: s.top + y * k };
    },
    [x, y]
  );

test('draw a chalk line, undo it, and draw again; it is saved for the month', async ({ as, board }) => {
  const page = await as('tablet');
  const ym = await shownYm(page);
  await board.admin.post('/api/art/clear', { ym });
  await page.reload();
  await page.waitForTimeout(1200);
  await page.locator('#drawBtn').click();
  await expect(page.locator('body')).toHaveClass(/drawing/);
  const line = async y => {
    const a = await onScreen(page, 300, y),
      b = await onScreen(page, 520, y + 40);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 6 });
    await page.mouse.move(b.x, b.y, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(500);
  };
  await line(250);
  await expect.poll(async () => (await art(board, ym)).length).toBe(1);
  await page.locator('#undoBtn').click();
  await expect.poll(async () => (await art(board, ym)).length).toBe(0);
  await line(300);
  await expect.poll(async () => (await art(board, ym)).length).toBe(1);
  const [stroke] = await art(board, ym);
  expect(stroke.p.length).toBeGreaterThan(6);
  await page.locator('#drawBtn').click(); // Done drawing
  await expect(page.locator('body')).not.toHaveClass(/drawing/);
  expect(page.errors).toEqual([]);
});

test('a picture is dragged to another day and made bigger by its corner; it is saved there', async ({ as, board }) => {
  const page = await as('tablet');
  const ym = await shownYm(page);
  await board.admin.post('/api/art/clear', { ym });
  await board.admin.post('/api/art/bulk', {
    ym,
    items: [{ k: 'g', x: 300, y: 300, w: 100, h: 100, src: '/api/clip/dd-snowman.svg', mode: 'still' }]
  });
  const drag = async (from, to) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 8 });
  };
  await page.locator('#drawBtn').click();
  await page.locator('#selectBtn').click();
  const pic = page.locator('.gifLayer img[src*="dd-snowman"]');
  const before = (await pic.boundingBox())!;
  await drag(await onScreen(page, 300, 300), await onScreen(page, 500, 400));
  await expect.poll(async () => (await pic.boundingBox())!.x).toBeGreaterThan(before.x + 50); // follows the finger
  await page.mouse.up();
  await expect.poll(async () => (await art(board, ym))[0].x).toBeGreaterThan(480);
  const g = (await page.getByLabel('Drag to resize').boundingBox())!;
  await drag({ x: g.x + g.width / 2, y: g.y + g.height / 2 }, { x: g.x + 60, y: g.y + 60 });
  await page.mouse.up();
  await expect.poll(async () => (await art(board, ym))[0].w).toBeGreaterThan(130);
  await board.admin.post('/api/art/clear', { ym });
  expect(page.errors).toEqual([]);
});

test('Fill the screen: taller days, and what is drawn there lands on the same day for every screen', async ({
  as,
  board
}) => {
  const page = await as('tablet', { context: { viewport: { width: 1280, height: 1000 } } });
  const ym = await shownYm(page);
  await board.admin.post('/api/art/clear', { ym });
  const fill = (on: boolean) =>
    page.evaluate(
      on =>
        fetch('api/boardfit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
          body: JSON.stringify({ fill: on })
        }),
      on
    );
  const day = page.locator('#grid .day[data-date$="-21"]').first();
  const before = (await day.boundingBox())!;
  await fill(true);
  await page.reload();
  await page.waitForTimeout(1200);
  const tall = (await day.boundingBox())!;
  expect(tall.height).toBeGreaterThan(before.height * 1.2); // taller days
  // a line across the middle of the 21st, on the taller board
  await page.locator('#drawBtn').click();
  const y = tall.y + tall.height * 0.6;
  await page.mouse.move(tall.x + tall.width * 0.2, y);
  await page.mouse.down();
  await page.mouse.move(tall.x + tall.width * 0.5, y + 4, { steps: 6 });
  await page.mouse.move(tall.x + tall.width * 0.8, y, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await art(board, ym)).length).toBe(1);
  await page.locator('#drawBtn').click();
  // kept on the board's own layout: back on the 21st, where the board isn't filling the screen
  await fill(false);
  await page.reload();
  await page.waitForTimeout(1200);
  const d = (await day.boundingBox())!;
  const line = (await page.locator('.artSvg path').first().boundingBox())!;
  const cy = line.y + line.height / 2;
  expect(cy).toBeGreaterThan(d.y);
  expect(cy).toBeLessThan(d.y + d.height);
  expect(line.x).toBeGreaterThan(d.x);
  expect(line.x + line.width).toBeLessThan(d.x + d.width);
  await board.admin.post('/api/art/clear', { ym });
  expect(page.errors).toEqual([]);
});

test('a border moves art on the calendar onto the same days, and back when it comes off', async ({ as, board }) => {
  const page = await as('tablet');
  const ym = await shownYm(page);
  await board.admin.post('/api/art/clear', { ym });
  await board.admin.post('/api/border', { ym, border: null });
  await page.reload();
  await page.waitForTimeout(1200);
  const cell = date =>
    page.evaluate(d => {
      const s = document.getElementById('slate').getBoundingClientRect(),
        k = s.width / 1252,
        e = document.querySelector(`[data-date="${d}"]`).getBoundingClientRect();
      return { x: (e.left - s.left) / k, y: (e.top - s.top) / k, w: e.width / k, h: e.height / k };
    }, date);
  const date = `${ym}-12`,
    c = await cell(date);
  const ring = [];
  for (let a = 0; a <= 6.3; a += 0.3) ring.push(c.x + c.w / 2 + Math.cos(a) * 20, c.y + c.h / 2 + Math.sin(a) * 20);
  const { id } = await (await board.admin.post('/api/art', { ym, stroke: { c: '#F6B3CB', w: 4, p: ring } })).json();
  const beside = await (
    await board.admin.post('/api/art', { ym, stroke: { c: '#F2D479', w: 4, p: [40, 20, 60, 40] } })
  ).json();
  const middle = async () => {
    const it = (await art(board, ym)).find(i => i.id === id),
      xs = it.p.filter((_, i) => !(i % 2)),
      ys = it.p.filter((_, i) => i % 2);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  };
  await page.reload();
  await page.waitForTimeout(1200);

  await board.admin.post('/api/border', { ym, border: { items: ['jack-o-lantern', 'ghost'], size: 'm' } });
  await expect.poll(async () => (await (await board.admin.api('/api/meta?ym=' + ym)).json()).artPad).toBe(32);
  await expect(page.locator('#borderLayer img').first()).toBeVisible();
  const c2 = await cell(date),
    [mx, my] = await middle();
  expect(Math.abs(mx - (c2.x + c2.w / 2))).toBeLessThan(3);
  expect(Math.abs(my - (c2.y + c2.h / 2))).toBeLessThan(3);
  expect((await art(board, ym)).find(i => i.id === beside.id).p.slice(0, 2)).toEqual([40, 20]); // beside the title: stays put

  await board.admin.post('/api/border', { ym, border: null });
  await expect.poll(async () => (await (await board.admin.api('/api/meta?ym=' + ym)).json()).artPad).toBe(0);
  const [bx, by] = await middle();
  expect(Math.abs(bx - (c.x + c.w / 2))).toBeLessThan(2);
  expect(Math.abs(by - (c.y + c.h / 2))).toBeLessThan(2);
});

test('the border popup: pick a ready-made set, see it, cancel puts it back', async ({ as, board }) => {
  const page = await as('tablet');
  const ym = await shownYm(page);
  await board.admin.post('/api/border', { ym, border: null });
  await page.reload();
  await page.waitForTimeout(1200);
  await page.locator('#borderBtn').click();
  await expect(page.locator('#borderSheet')).toBeVisible();
  await page.locator('#borderSheet .seg', { hasText: 'Halloween' }).click();
  await expect(page.locator('#borderLayer img').first()).toBeVisible(); // shown while picking
  await page.locator('#borderSheet').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('#borderLayer img')).toHaveCount(0);
});

test('the border popup: the lights and holly borders are there', async ({ as, board }) => {
  const page = await as('tablet');
  const ym = await shownYm(page);
  await board.admin.post('/api/border', { ym, border: null });
  await page.reload();
  await page.waitForTimeout(1200);
  await page.locator('#borderBtn').click();
  await expect(page.locator('#borderSheet .seg', { hasText: 'Holly & bows' })).toBeVisible();
  await page.locator('#borderSheet .seg', { hasText: 'Twinkling lights' }).click();
  await expect(page.locator('#borderLayer img').first()).toBeVisible();
  // the board's version in the address: a bulb redrawn in an update shows, not the one the screen kept
  await expect(page.locator('#borderLayer img').first()).toHaveAttribute('src', /cp-bulb-red\.svg\?v=\d+\.\d+\.\d+$/);
  await page.locator('#borderSheet').getByRole('button', { name: 'Cancel' }).click();
});

test('week view, Split View: the spaces under the week sit inside the lights', async ({ as, board }) => {
  const page = await as('family', { context: { viewport: { width: 1280, height: 800 } } });
  await page.goto(page.url().replace(/edit$/, 'week'));
  await page.waitForSelector('#grid .day');
  // (a week across two months: the border is either month's)
  const days = await page
    .locator('#grid .day')
    .evaluateAll(els => els.map(e => e.getAttribute('data-date')!.slice(0, 7)));
  const months = [...new Set(days)];
  const lights = 'cp-bulb-red cp-bulb-gold cp-bulb-green cp-bulb-blue cp-bulb-pink cp-bulb-purple'.split(' ');
  for (const ym of months)
    await board.admin.post('/api/border', { ym, border: { items: lights, color: '#F2D479', size: 'm' } });
  const view = (v: object) =>
    page.evaluate(
      v =>
        fetch('api/weekview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
          body: JSON.stringify(v)
        }),
      v
    );
  await view({ split: true, a: 'meals', b: 'draw' });
  await page.reload();
  await expect(page.locator('.slate .under .space')).toHaveCount(2);
  await expect(page.locator('#borderLayer img').first()).toBeVisible();
  const under = (await page.locator('.slate .under').boundingBox())!;
  const spaces = await page.locator('.slate .under .space').evaluateAll(els => els.map(e => e.getBoundingClientRect()));
  const bulbs = await page.locator('#borderLayer img').evaluateAll(els => els.map(e => e.getBoundingClientRect()));
  // no bulb on a space: each one is outside all of them
  for (const b of bulbs)
    for (const s of spaces)
      expect(b.right <= s.left || b.left >= s.right || b.bottom <= s.top || b.top >= s.bottom).toBe(true);
  expect(bulbs.some(b => b.top >= under.y + under.height - 60)).toBe(true); // (the bottom row is under the spaces)
  await view({ split: false, a: 'photos', b: 'draw' });
  for (const ym of months) await board.admin.post('/api/border', { ym, border: null });
});

test('🎀 the board decorates itself: a birthday’s border and pictures, its own, taken down with a tap', async ({
  as,
  board
}) => {
  const { date, ym } = thisMonth();
  await board.admin.post('/api/border', { ym, border: null });
  const meta = async () =>
    (await (await board.admin.api('/api/meta?ym=' + ym)).json()) as { artPad?: number; border?: unknown };
  const pad = (await meta()).artPad;
  const ev = await (await board.admin.post('/api/events', { title: 'Theo’s birthday', date, allDay: true })).json();
  // a holiday that's today (New Year's Day) goes up before a birthday: taken down first
  const { events } = await (await board.admin.api('/api/month?ym=' + ym)).json();
  for (const e of events.filter(e => e.holiday && e.start === date))
    await board.admin.post('/api/decorate/down', { key: `${e.title}|${date}` });
  await board.admin.post('/api/decorate', { on: true, birthdays: true });
  try {
    const wall = await as('wall');
    await expect(wall.locator('#borderLayer img').first()).toBeVisible();
    await expect(wall.locator('#borderLayer img').first()).toHaveAttribute('src', /birthday-cake/);
    await expect(
      wall.locator(`#grid [data-date="${date}"]`).getByRole('img', { name: 'The board’s decorations' })
    ).toBeVisible();
    // the tablet shows it too, and saves nothing of it: not the border, not the art moved over
    const tab = await as('tablet');
    await expect(tab.locator('#borderLayer img').first()).toBeVisible();
    await tab.waitForTimeout(800);
    expect(await meta()).toMatchObject({ artPad: pad });
    expect((await meta()).border).toBeUndefined();
    // taken down with a tap, for this one only
    await tab.locator('#borderBtn').waitFor();
    await tab.locator('#decorDown').click();
    // the birthday's are gone (a holiday in the week, if there is one, goes up in their place)
    await expect(tab.locator('#borderLayer img[src*="birthday-cake"]')).toHaveCount(0);
    await expect(wall.locator('#borderLayer img[src*="birthday-cake"]')).toHaveCount(0);
    await expect(wall.locator(`#grid [data-date="${date}"] .decor`)).toHaveCount(0);
    expect(wall.errors.concat(tab.errors)).toEqual([]);
  } finally {
    await board.admin.post('/api/decorate', { on: false, birthdays: false });
    await board.admin.post('/api/events/delete', { ref: { href: ev.href }, origDate: date });
  }
});
