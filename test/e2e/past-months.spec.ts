/*
===============================================================================
 Family Chalk Planner | Tests | e2e/past-months.spec.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-07

 Purpose:
     🗂️ From past months in ✏️ Draw: last year's same month first, its
     pieces listed and picked in the month or the list, then placed on this
     month as one picture, with last year's left as it was. Not on the
     week; no months with art, or a month whose calendar can't be read,
     still work.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude

                                  The preview is measured once it has its size
                                  (WebKit sizes it a moment later).
===============================================================================
*/

import type { Locator } from '@playwright/test';
import { expect, test, thisMonth } from './fixtures.ts';

test.describe.configure({ mode: 'serial' });

const { ym, name } = thisMonth();
const lastYear = `${Number(ym.slice(0, 4)) - 1}${ym.slice(4)}`;
const line = (x: number, y: number, g?: string) => ({ c: '#EDEAE0', w: 6, p: [x, y, x + 60, y], ...(g ? { g } : {}) });
const OLD = [
  { ...line(200, 200, 'pair'), cv: 'hide' }, // last year it hid the events under it
  { ...line(200, 230, 'pair'), cv: 'hide' },
  { k: 't', s: 'Boo!', x: 600, y: 300, c: '#F2D479', z: 40 },
  line(900, 400),
  line(900, 430),
  line(900, 460)
];

// the preview, once it has its size: it fits itself to the popup a moment after opening (later in WebKit)
async function previewBox(sheet: Locator) {
  await expect
    .poll(() =>
      sheet.evaluate(el => {
        const room = el.querySelector('.pastbody')!.clientWidth;
        return Math.abs(el.querySelector('.pastprev')!.getBoundingClientRect().width - Math.min(0.6 * 1252, room));
      })
    )
    .toBeLessThan(1);
  return (await sheet.locator('.pastprev').boundingBox())!;
}

test.beforeAll(async ({ board }) => {
  await board.admin.post('/api/art/clear', { ym });
  await board.admin.post('/api/art/clear', { ym: lastYear });
  await board.admin.post('/api/art/bulk', { ym: lastYear, items: OLD });
});
test.afterAll(async ({ board }) => {
  await board.admin.post('/api/art/clear', { ym });
  await board.admin.post('/api/art/clear', { ym: lastYear });
});

test('last year’s month first; a picture picked in it is placed on this month, last year’s untouched', async ({
  as,
  board
}) => {
  const t = await as('tablet', { path: '/edit' });
  await t.locator('#drawBtn').click();
  await t.locator('#pastBtn').click();
  const sheet = t.locator('#pastSheet');
  await expect(sheet.locator('.pastnav select option').first()).toHaveText(`${name} ${lastYear.slice(0, 4)}`);
  const pieces = sheet.locator('.pastpiece');
  await expect(pieces).toHaveCount(3);
  await expect(pieces.nth(0)).toContainText('🖼️ Picture');
  await expect(pieces.nth(1)).toContainText('🔤 Boo!');
  await expect(pieces.nth(2)).toContainText('✏️ 3 lines');
  const place = sheet.getByRole('button', { name: 'Place them' });
  await expect(place).toBeDisabled();

  // a tap on one of the pair's lines picks the pair, and ticks it in the list
  const prev = await previewBox(sheet);
  const k = prev.width / 1252;
  await t.mouse.click(prev.x + 230 * k, prev.y + 200 * k);
  await expect(pieces.nth(0)).toHaveClass(/on/);
  await expect(sheet).toContainText('1 picked');
  if (process.env.SHOTS) await t.screenshot({ path: process.env.SHOTS + '/past-months.png' });
  // a tap on one loose line picks just that one (the list's "3 lines" isn't all picked)
  await t.mouse.click(prev.x + 930 * k, prev.y + 430 * k);
  await expect(sheet).toContainText('2 picked');
  await expect(pieces.nth(2)).not.toHaveClass(/on/);
  // the list un-ticks the pair
  await pieces.nth(0).click();
  await expect(sheet).toContainText('1 picked');
  await pieces.nth(0).click();

  await place.click();
  await expect(sheet).toBeHidden();
  const slate = (await t.locator('.slate').first().boundingBox())!;
  await t.mouse.click(slate.x + slate.width / 2, slate.y + slate.height / 2);
  await expect
    .poll(async () => ((await (await board.admin.api('/api/art?ym=' + ym)).json()) as unknown[]).length)
    .toBe(3);
  const placed = (await (await board.admin.api('/api/art?ym=' + ym)).json()) as {
    g?: string;
    cv?: string;
  }[];
  expect(new Set(placed.map(x => x.g)).size).toBe(1); // one picture
  // this month's events under it are asked about afresh, never hidden because they were last year
  expect(placed.filter(x => x.cv === 'hide')).toEqual([]);

  expect(((await (await board.admin.api('/api/art?ym=' + lastYear)).json()) as unknown[]).length).toBe(OLD.length);
  expect(t.errors).toEqual([]);
});

test('a drag picks what’s in the box; with no calendar for the month, its art still shows', async ({ as }) => {
  const t = await as('tablet', { path: '/edit' });
  await t.route(`**/api/month?ym=${lastYear}`, r => r.fulfill({ status: 500, body: '{}' }));
  await t.locator('#drawBtn').click();
  await t.locator('#pastBtn').click();
  const sheet = t.locator('#pastSheet');
  await expect(sheet.locator('.pastpiece')).toHaveCount(3);
  await expect(sheet.locator('.pastprev .artSvg')).toBeVisible();
  await expect(sheet.locator('.pastprev .cal')).toHaveCount(0);
  const prev = await previewBox(sheet);
  const k = prev.width / 1252;
  await t.mouse.move(prev.x + 850 * k, prev.y + 380 * k);
  await t.mouse.down();
  await t.mouse.move(prev.x + 1000 * k, prev.y + 480 * k, { steps: 5 });
  await t.mouse.up();
  await expect(sheet).toContainText('3 picked');
});

test('a month with a border: the preview draws it, with the art on the days as that month shows them', async ({
  as,
  board
}) => {
  // the border came after the art (so the board moved the art onto the smaller days)
  await board.admin.post('/api/border', {
    ym: lastYear,
    border: { items: ['gi-pumpkin'], color: '#E8A35C', size: 'l' }
  });
  try {
    const t = await as('tablet', { path: '/edit' });
    await t.locator('#drawBtn').click();
    await t.locator('#pastBtn').click();
    const sheet = t.locator('#pastSheet');
    await expect(sheet.locator('.pastprev #borderLayer')).toBeVisible();
    await expect(sheet.locator('.pastpiece')).toHaveCount(3);
    // the pair, picked in the list, is outlined where it's drawn: inside the border, not on it
    await sheet.locator('.pastpiece').first().click();
    const mark = (await sheet.locator('.pastmarks rect').first().boundingBox())!;
    const prev = await previewBox(sheet);
    const k = prev.width / 1252;
    expect((mark.x - prev.x) / k).toBeGreaterThan(200 - 6); // moved in (and down) with the days, from x 200
    expect(t.errors).toEqual([]);
  } finally {
    await board.admin.post('/api/border', { ym: lastYear, border: null });
  }
});

test('no months with art: it says so; the week has no 🗂️', async ({ as }) => {
  const t = await as('tablet', { path: '/edit' });
  await t.route('**/api/art/months', r => r.fulfill({ json: { months: [] } }));
  await t.locator('#drawBtn').click();
  await t.locator('#pastBtn').click();
  await expect(t.locator('#pastSheet')).toContainText('No earlier months have art yet.');
  const w = await as('tablet', { path: '/week' });
  await w.locator('#drawBtn').click();
  await expect(w.locator('#tools')).toBeVisible();
  await expect(w.locator('#pastBtn')).toHaveCount(0);
});
