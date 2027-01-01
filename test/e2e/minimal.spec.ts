/*
===============================================================================
 Family Chalk Planner | Tests | Browser | minimal.spec.ts
===============================================================================
 Version:   1.7.1
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-15
 Updated:   2027-01-01

 Purpose:
     ▤ Minimal (an idea from Jon Schiavi): a small tablet standing up and
     sideways in the board's chalk, the Plain look, a phone's List, and a
     tablet that didn't pick it staying the full board.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.6.0    2026-12-15   joshua    New file.
                        claude

 1.7.1     2027-01-01   joshua    A phone's month: dots, rows the same height,
                        claude    and a tap opens the day.
===============================================================================
*/

import { test, expect, thisMonth } from './fixtures.ts';

const SMALL = { width: 744, height: 1133 }; // an iPad mini standing up
const setMinimal = (page, value) =>
  page.evaluate(
    v =>
      fetch('api/minimal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
        body: JSON.stringify({ value: v })
      }).then(r => r.status),
    value
  );

test.afterEach(async ({ as }) => {
  // (the setting is the signed-in person's: back to the default for the other tests)
  await setMinimal(await as('tablet', { settle: false }), null);
});

test('▤ Minimal on a small tablet: the chalk month, today under it, a chore ticked, decorations set aside', async ({
  as,
  board
}) => {
  const { date, ym } = thisMonth();
  await board.admin.post('/api/events', { title: 'Swim practice', date, allDay: false, time: '15:30', minutes: 60 });
  await board.admin.post('/api/art/bulk', {
    ym,
    items: [{ k: 'g', x: 300, y: 300, w: 80, h: 80, src: '/api/clip/dd-winter-cocoa.svg' }]
  });
  await board.admin.post('/api/chores/save', { example: true });
  const page = await as('tablet', { context: { viewport: SMALL } });
  await expect(page.locator('#miniPanel')).toHaveCount(0); // (a tablet doesn't go Minimal by itself)
  // picked in ⚙️ Settings → 🖥️ This screen
  await page.goto(page.url().replace(/edit$/, 'settings'));
  await page.locator('#thisScreen').getByRole('radio', { name: '▤ Minimal', exact: true }).click();
  await expect(page.locator('#thisScreen').getByRole('radio', { name: '🖍️ Same as the board' })).toBeChecked();
  await page.goto(page.url().replace(/settings$/, 'edit'));
  await expect(page.locator('html')).toHaveAttribute('data-minimal', 'tablet');
  const panel = page.locator('#miniPanel');
  await expect(panel).toBeVisible();
  await expect(panel.locator('.mday').first()).toContainText('Swim practice');
  await expect(page.locator('.slate.mport #grid')).toBeVisible();
  await expect(page.locator('.slate img[src*="dd-winter-cocoa"]')).toHaveCount(0); // the art, set aside
  await expect(page.locator('.slate .notes')).toHaveCount(0);
  await expect(page.locator('#drawBtn')).toBeHidden();
  await expect(page.locator('#addBtn')).toBeVisible();
  // a chore ticked off from under the month
  const chore = panel.locator('.mcheck').first();
  const was = (await chore.getAttribute('aria-pressed')) === 'true';
  await chore.click();
  await expect(chore).toHaveAttribute('aria-pressed', String(!was));
  if (!was) await chore.click(); // (left as it was)
  // the slate keeps the board's chalk letters
  const font = await page.locator('.slate').evaluate(e => getComputedStyle(e).fontFamily);
  expect(font).not.toMatch(/system-ui/);
  await page.screenshot({ path: test.info().outputPath('tablet.png') });
  // the art is still there on the full board
  const arts = await (await board.admin.api('/api/art?ym=' + ym)).json();
  expect(arts.length).toBeGreaterThan(0);

  // sideways: today beside the month
  await page.setViewportSize({ width: 1133, height: 744 });
  await expect(page.locator('.slate.mland #miniPanel')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('sideways.png') });

  // Plain, light
  await setMinimal(page, { layout: 'minimal', look: 'plain', colors: 'light', start: 'list' });
  await page.setViewportSize(SMALL);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-plain', 'light');
  expect(await page.locator('.slate').evaluate(e => getComputedStyle(e).fontFamily)).toMatch(/system-ui/);
  await page.screenshot({ path: test.info().outputPath('plain.png') });
  await board.admin.post('/api/art/clear', { ym });
  expect(page.errors).toEqual([]);
});

test('▤ Minimal on a phone by itself: the List of the days ahead, then the month', async ({ as, board }) => {
  const { date, ym } = thisMonth();
  await board.admin.post('/api/events', { title: 'Piano', date, allDay: false, time: '16:00', minutes: 30 });
  // (a big title, as one picked in 🎨 Style)
  await board.admin.post('/api/meta', { ym, title: { f: 7, c: '#9CC9E6', o: '#FFFFFF', z: 90, l: 'sticker' } });
  const page = await as('phone', { path: '/edit' });
  await expect(page.locator('html')).toHaveAttribute('data-minimal', 'phone');
  const list = page.locator('#agenda');
  await expect(list).toBeVisible();
  await expect(list.locator('.mday').first()).toContainText('Piano');
  await page.screenshot({ path: test.info().outputPath('phone.png') });
  await page.locator('#mswitch-month').click();
  await expect(page.locator('#grid')).toBeVisible();
  await expect(list).toHaveCount(0);
  // a day is too small for words there: a dot for each event, and its card on a tap
  const day = page.locator(`#grid [data-date="${date}"]`);
  await expect(day.locator('.evdots i')).not.toHaveCount(0);
  await expect(page.locator('#grid .ev')).toHaveCount(0);
  // the days are all the same height, and the month's name is clear of List | Month
  const tall = await page.locator('#grid .week').evaluateAll(l => l.map(e => e.getBoundingClientRect().height));
  expect(Math.max(...tall) - Math.min(...tall)).toBeLessThan(2);
  const sw = (await page.locator('.mswitch').boundingBox())!;
  const name = (await page.locator('#monthName .mn').boundingBox())!;
  expect(name.y).toBeGreaterThanOrEqual(sw.y + sw.height - 1);
  await page.screenshot({ path: test.info().outputPath('phone-month.png') });
  await day.click();
  await expect(page.locator('.daylist')).toContainText('Piano');
  await board.admin.post('/api/meta', { ym, title: null });
  expect(page.errors).toEqual([]);
});
