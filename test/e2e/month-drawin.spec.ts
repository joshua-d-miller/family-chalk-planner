/*
===============================================================================
 Family Chalk Planner | Tests | e2e/month-drawin.spec.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     The month drawing itself in, on a real screen: a new month waits for
     the first tap (which opens nothing), the grid's lines and the month's
     name write themselves on, and then the board is just there. A tap
     skips it; reduce motion, the switch off and a screen's very first look
     never play it, but remember the month.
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

// the month before this one ('2026-11' in December)
const lastMonth = () => {
  const [y, m] = thisMonth().ym.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
};
// a screen that drew last month in (its storage, before the page opens)
const drewLastMonth = (url: string, ym = lastMonth()) => ({
  storageState: { cookies: [], origins: [{ origin: url, localStorage: [{ name: 'chalkMonthIn', value: ym }] }] }
});
const remembered = (p: Page) => p.evaluate(() => localStorage.getItem('chalkMonthIn'));
const tapMiddle = async (p: Page) => {
  const b = (await p.locator('.slate').boundingBox())!;
  await p.mouse.click(b.x + b.width * 0.5, b.y + b.height * 0.6);
};

test('a new month draws itself in on the first tap, then the board is just there', async ({ as, board }) => {
  const w = await as('wall', { context: drewLastMonth(board.url) });
  await expect(w.locator('.monthask')).toHaveCount(1);
  await expect(w.locator('svg.monthin')).toHaveCount(0); // never by itself
  await tapMiddle(w);
  await expect(w.locator('svg.monthin')).toHaveCount(1);
  expect(await w.locator('svg.monthin path').count()).toBeGreaterThanOrEqual(10);
  await expect(w.locator('.slate.monthin')).toHaveCount(1);
  await expect(w.locator('#dayView')).toHaveCount(0); // that tap opened nothing
  // about 3 seconds, then the board as always
  await expect(w.locator('svg.monthin')).toHaveCount(0, { timeout: 5000 });
  await expect(w.locator('.slate.monthin, .monthask')).toHaveCount(0);
  expect(await remembered(w)).toBe(thisMonth().ym);
  // and the next tap opens a day as usual
  const { date } = thisMonth();
  const cell = (await w.locator(`#grid [data-date="${date}"]`).boundingBox())!;
  await w.mouse.click(cell.x + cell.width / 2, cell.y + cell.height - 6);
  await expect(w.locator('#dayView')).toHaveCount(1);
  // once a month
  await w.reload();
  await w.waitForTimeout(800);
  await expect(w.locator('.monthask, svg.monthin')).toHaveCount(0);
  expect(w.errors).toEqual([]);
});

test('a tap skips it, and opens nothing', async ({ as, board }) => {
  const w = await as('wall', { context: drewLastMonth(board.url) });
  await tapMiddle(w);
  await expect(w.locator('svg.monthin')).toHaveCount(1);
  await w.waitForTimeout(600);
  await tapMiddle(w);
  await expect(w.locator('svg.monthin, .slate.monthin')).toHaveCount(0, { timeout: 500 });
  await expect(w.locator('#dayView')).toHaveCount(0);
  expect(await remembered(w)).toBe(thisMonth().ym);
  expect(w.errors).toEqual([]);
});

test('not with reduce motion, and not on a screen switched off: the month is remembered all the same', async ({
  as,
  board
}) => {
  const still = await as('wall', { context: { ...drewLastMonth(board.url), reducedMotion: 'reduce' } });
  await still.waitForTimeout(800);
  await expect(still.locator('.monthask, svg.monthin')).toHaveCount(0);
  expect(await remembered(still)).toBe(thisMonth().ym);
  // the wall switched off in the console
  const id = (await (await board.admin.api('/api/devices')).json()).devices.find(
    (d: { role: string }) => d.role === 'view'
  ).id;
  await board.admin.post('/api/devices/monthin', { id, value: false });
  try {
    const off = await as('wall', { context: drewLastMonth(board.url) });
    await off.waitForTimeout(800);
    await expect(off.locator('.monthask, svg.monthin')).toHaveCount(0);
    expect(await remembered(off)).toBe(thisMonth().ym);
  } finally {
    await board.admin.post('/api/devices/monthin', { id, value: null });
  }
});

test('a screen’s very first look remembers the month quietly', async ({ as }) => {
  const w = await as('wall');
  await w.waitForTimeout(800);
  await expect(w.locator('.monthask, svg.monthin')).toHaveCount(0);
  expect(await remembered(w)).toBe(thisMonth().ym);
});

test('on a light board, its lines are the board’s own line colour', async ({ as, board }) => {
  await board.admin.post('/api/theme', { p: 'classic', o: {}, s: 'white' });
  try {
    const w = await as('wall', { context: drewLastMonth(board.url) });
    const grid = await w.locator('#grid').evaluate(g => getComputedStyle(g).borderTopColor);
    await tapMiddle(w);
    const stroke = await w.locator('svg.monthin path').first().getAttribute('stroke');
    expect(stroke).toBe(grid);
    // the real grid's lines are hidden while it draws (never doubled)
    expect(await w.locator('#grid').evaluate(g => getComputedStyle(g).borderTopColor)).toBe('rgba(0, 0, 0, 0)');
    expect(w.errors).toEqual([]);
  } finally {
    await board.admin.post('/api/theme', { p: 'classic', o: {} });
  }
});

test('its switch: on a screen’s ⚙️ Settings, and for the wall in the console', async ({ as, board }) => {
  const t = await as('tablet', { path: '/settings' });
  const seg = t.getByRole('radiogroup', { name: '✍️ The month draws itself in' });
  await expect(seg.getByRole('radio', { name: 'This board’s usual (on)' })).toBeVisible();
  await seg.getByRole('radio', { name: 'Off' }).click();
  const mine = () => t.evaluate(async () => (await (await fetch('api/monthin')).json()).mine);
  await expect.poll(mine).toBe(false);
  await seg.getByRole('radio', { name: 'This board’s usual (on)' }).click();
  await expect.poll(mine).toBe(null);
  // the wall's, in 📺 Screens
  const { id, name } = (await (await board.admin.api('/api/devices')).json()).devices.find(
    (d: { role: string }) => d.role === 'view'
  );
  const page = await as('admin', { path: '/admin' });
  const pick = page.getByRole('combobox', { name: '✍️ The month draws itself in on ' + name });
  if (!(await pick.isVisible())) await page.getByText('📺 Screens', { exact: false }).first().click();
  const of = async () => (await (await board.admin.api('/api/devices/monthin')).json()).screens[id];
  try {
    await pick.selectOption('false');
    await expect.poll(of).toBe(false);
    await pick.selectOption('true');
    await expect.poll(of).toBe(true);
  } finally {
    await pick.selectOption('');
  }
  await expect.poll(of).toBe(undefined);
  expect(t.errors).toEqual([]);
});
