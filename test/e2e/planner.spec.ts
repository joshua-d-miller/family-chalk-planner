/*
===============================================================================
 Family Chalk Planner | Tests | planner.spec.ts
===============================================================================
 Version:   1.7.1
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-15
 Updated:   2027-01-01

 Purpose:
     The planner extras in a real browser: the month's 📝 notes in the
     Notes column (added and removed on a screen that edits, shown on the
     wall), 🗓️ Plan next week (last week's events offered again, one
     unticked, the rest added a week on) and 🖨️ printing a month (the
     print dialog opens, the bar above it isn't printed, its notes are).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.6.0    2026-12-15   joshua    New file.
                        claude

 1.6.0    2026-12-15   joshua    A sticker on a day becomes its event.
                        claude

 1.6.0    2026-12-15   joshua    Home Assistant alerts in the Notes column.
                        claude

 1.7.1     2027-01-01   joshua    A sticker is put down once the board is ready
                        claude    for it.
===============================================================================
*/

import { test, expect, thisMonth } from './fixtures.ts';

const day = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

test('📝 this month’s notes: added and removed on the family tablet, shown on the wall', async ({ as, board }) => {
  await board.admin.post('/api/right-pages', { view: 'month', pages: ['info', 'monthnotes'] });
  const fam = await as('family');
  const box = fam.locator('.nslot-monthnotes .mnadd');
  await box.fill('Field trip money due');
  await box.press('Enter');
  await expect(fam.locator('.nslot-monthnotes li', { hasText: 'Field trip money due' })).toBeVisible();
  const wall = await as('wall');
  await expect(wall.locator('.nslot-monthnotes li', { hasText: 'Field trip money due' })).toBeVisible();
  await expect(wall.locator('.nslot-monthnotes .mnadd')).toHaveCount(0); // (the wall only shows them)
  // another month has its own (none yet)
  await fam.locator('#next').click();
  await expect(fam.locator('.nslot-monthnotes li')).toHaveCount(0);
  await fam.locator('#prev').click();
  await fam.getByRole('button', { name: 'Remove Field trip money due' }).click();
  await expect(wall.locator('.nslot-monthnotes li')).toHaveCount(0);
  await board.admin.post('/api/right-pages', { view: 'month', pages: null });
  expect(fam.errors.concat(wall.errors)).toEqual([]);
});

test('🗓️ plan next week: last week’s events offered a week on; the ticked ones are added', async ({ as, board }) => {
  const { date: today } = thisMonth();
  await board.admin.post('/api/events', {
    title: 'Piano lesson',
    date: day(today, -2),
    allDay: false,
    time: '16:00',
    minutes: 30
  });
  await board.admin.post('/api/events', { title: 'Library run', date: day(today, -1), allDay: true });
  const fam = await as('family');
  await fam.evaluate(() =>
    fetch('api/menustyle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
      body: JSON.stringify({ style: 'right', quick: ['plan'] })
    })
  );
  await fam.locator('#dock-plan').click();
  const card = fam.locator('#planWeek');
  await expect(card.getByText('Piano lesson')).toBeVisible();
  // (other tests' events of the last week are offered too: only Piano lesson stays ticked)
  for (const box of await card.locator('li', { hasNotText: 'Piano lesson' }).getByRole('checkbox').all())
    await box.uncheck();
  await card.getByRole('button', { name: 'Add 1 event' }).click();
  await expect(card).toHaveCount(0);
  const next = day(today, 5);
  const months = await Promise.all(
    [...new Set([next.slice(0, 7), today.slice(0, 7)])].map(async ym =>
      (await board.admin.api('/api/month?ym=' + ym)).json()
    )
  );
  const evs = months.flatMap(m => m.events) as { title: string; start: string; hm?: string }[];
  expect(evs.find(e => e.title === 'Piano lesson' && e.start === next)?.hm).toBe('16:00');
  expect(evs.some(e => e.title === 'Library run' && e.start === day(today, 6))).toBe(false);
  // opened again: what's already on next week isn't offered twice
  await fam.locator('#dock-plan').click();
  await expect(card.locator('li', { hasText: 'Piano lesson' })).toHaveCount(0);
  await expect(card.locator('li', { hasText: 'Library run' })).toBeVisible();
  await card.getByRole('button', { name: 'Not now' }).click();
  await fam.evaluate(() =>
    fetch('api/menustyle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
      body: JSON.stringify({ style: 'cork', quick: [] })
    })
  );
  expect(fam.errors).toEqual([]);
});

test('🖨️ print the month: the print dialog opens, only the month and its notes are printed', async ({ as, board }) => {
  const { ym, name } = thisMonth();
  await board.admin.post('/api/monthnotes', { ym, lines: ['Book Nora’s checkup'] });
  const fam = await as('family', { path: '/outlook' });
  await fam.addInitScript(() => {
    (window as unknown as { printed: number }).printed = 0;
    window.print = () => void (window as unknown as { printed: number }).printed++;
  });
  await fam.getByRole('button', { name: 'Print a month' }).click();
  await fam.reload(); // (the print() stand-in is in place from the first load on)
  await expect(fam.locator('#printMonth h1')).toContainText(name);
  await expect(fam.locator('#printMonth .print-notes li')).toHaveText('Book Nora’s checkup');
  await expect.poll(() => fam.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  await fam.emulateMedia({ media: 'print' });
  await expect(fam.locator('.print-bar')).toBeHidden();
  await expect(fam.locator('#printMonth .mini-cal')).toBeVisible();
  await fam.emulateMedia({ media: 'screen' });
  await fam.getByRole('button', { name: 'The month after' }).click();
  await expect(fam.locator('#printMonth h1')).not.toContainText(name);
  await board.admin.post('/api/monthnotes', { ym, lines: [] });
  expect(fam.errors).toEqual([]);
});

test('a sticker put on a day can become that day’s event, through Write in', async ({ as, board }) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  const target = ym + '-20';
  const fam = await as('family', { context: { viewport: { width: 1280, height: 720 } } });
  await fam.locator('#editBtn').click();
  await fam.locator('#picturesBtn').click();
  const fl = fam.locator('#libSheet');
  await expect(fl.locator('.clipq')).toBeVisible();
  await fam.waitForTimeout(400); // (the sheet opening)
  await fl.locator('#pack-summer').click();
  await fl.locator('.ptile .ctile img[src*="/api/clip/dd-summer-sailboat."]').first().click();
  await expect(fam.locator('.drawLayer.tool-place')).toBeVisible(); // (ready to put it down)
  const cell = (await fam.locator(`#grid [data-date="${target}"]`).boundingBox())!;
  await fam.mouse.click(cell.x + cell.width / 2, cell.y + cell.height / 2);
  await fam.locator('#stuckEvent').click();
  const line = fam.locator('#writeIn input');
  await expect(line).toHaveValue('summer sailboat');
  await line.fill('Sailing 10am');
  await line.press('Enter');
  await expect(line).toHaveCount(0); // (written: the line closes)
  const evs = (await (await board.admin.api('/api/month?ym=' + ym)).json()).events;
  expect(evs.some(e => e.title === 'Sailing' && e.start.startsWith(target))).toBe(true);
  await board.admin.post('/api/art/clear', { ym });
  expect(fam.errors).toEqual([]);
});

test('Home Assistant alerts wait at the top of the Notes column, in chalk', async ({ as }) => {
  const wall = await as('wall');
  await wall.route('**/api/haalerts', r =>
    r.fulfill({
      json: { alerts: [{ entity: 'cover.garage_door', text: '🚗 The garage is open', since: Date.now() - 12 * 60e3 }] }
    })
  );
  await wall.reload();
  const a = wall.locator('.notes #haAlerts li');
  await expect(a).toHaveText(/^🚗 The garage is open · \d+ min$/); // (the screen keeps its own clock)
  expect(wall.errors).toEqual([]);
});
