/*
===============================================================================
 Family Chalk Planner | Tests | Browser | holidays-photos.spec.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Updated:   2026-12-05

 Purpose:
     Holidays (hide one, bring it back), ⚙️ Settings for editors, and the
     photos beside the month name.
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

 1.4.0     2026-11-28   joshua    The month title is measured once its font is
                        claude    in.

 1.5.0    2026-12-05   joshua    The title test waits for the calendar's days
                        claude    and puts the title back even if it fails.
===============================================================================
*/

import { test, expect } from './fixtures.ts';

// a month with a holiday on it (August has none)
async function monthWithHoliday(page) {
  for (let i = 0; i < 3 && !(await page.locator('#grid .ev.holiday').count()); i++) {
    await page.locator('#next').click();
    await page.waitForTimeout(700);
  }
  return page.locator('#grid .ev.holiday').first();
}

test('tap a holiday: the day list sends it to Settings to hide it every year, and back', async ({ as, board }) => {
  const page = await as('tablet');
  const hol = await monthWithHoliday(page);
  const name = (await hol.innerText()).replace(/^\S+\s/, '').trim(); // without its icon
  await hol.click();
  await expect(page.locator('#dayView')).toBeVisible();
  await expect(page.locator('#evSheet')).toHaveCount(0); // not "Add event"
  await page.locator('#dayView .daylist button.holiday').first().click();
  await expect(page).toHaveURL(/\/settings#holidays$/);
  const seg = page.locator('#holidays .seg', { hasText: name });
  await seg.click();
  await expect(seg).toHaveAttribute('aria-pressed', 'false');
  expect((await (await board.admin.api('/api/holidays')).json()).holidays.find(h => h.title === name).off).toBe(true);
  await seg.click();
  await expect(seg).toHaveAttribute('aria-pressed', 'true');
});

test('an editor sees Holidays in Settings but not the admin settings', async ({ as }) => {
  const page = await as('tablet', { path: '/settings' });
  await expect(page.locator('#holidays')).toBeVisible();
  await expect(page.getByLabel('Trash pickup')).toHaveCount(0); // trash day: admins only
});

test('photos beside the month name, and room to draw instead', async ({ as, board }) => {
  const page = await as('tablet');
  await expect(page.locator('#ptitle .tp').first()).toBeVisible();
  const n = await page.locator('#ptitle .tp').count();
  expect(n).toBeGreaterThan(0);
  // frames sit above the calendar, not over it
  const ok = await page.evaluate(() => {
    const cal = document.getElementById('calbody')!.getBoundingClientRect();
    return [...document.querySelectorAll('#ptitle .tp')].every(f => {
      const r = f.getBoundingClientRect();
      return r.height > 20 && r.bottom <= cal.top + 6;
    });
  });
  expect(ok).toBe(true);
  await page.locator('#photosBtn').click();
  await page.locator('#photosSheet').getByRole('radio', { name: 'Room to draw' }).click();
  await page.locator('#photosSheet').getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('#ptitle .tp')).toHaveCount(0);
  await page.locator('#photosBtn').click();
  await page.locator('#photosSheet').getByRole('radio', { name: 'Random photos' }).click();
  await page.locator('#photosSheet').getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('#ptitle .tp')).toHaveCount(n);
  void board;
});

test('the month title fits above the calendar, even extra large', async ({ as, board }) => {
  const page = await as('tablet');
  // (the calendar drawn first: on a busy machine it can come a moment after the page)
  const mid = (await page.locator('#grid [data-date]').nth(15).getAttribute('data-date'))!.slice(0, 7);
  await board.admin.post('/api/meta', { ym: mid, title: { f: 3, c: '#F3A35E', o: '#FFFFFF', z: 90 } });
  try {
    await page.reload();
    await page.locator('#monthName .mn').waitFor();
    await page.evaluate(() => document.fonts.ready);
    // (measured until the title has settled: its font comes in, then it's fitted; WebKit is sometimes slower)
    const top = () =>
      page.evaluate(() => {
        const s = document.getElementById('slate').getBoundingClientRect(),
          t = document.querySelector('#monthName .mn').getBoundingClientRect(),
          k = s.width / 1252;
        return (t.top - s.top) / k;
      });
    await expect.poll(top).toBeGreaterThan(-25); // the letters sit lower than their box; the box isn't pushed off the top
  } finally {
    await board.admin.post('/api/meta', { ym: mid, title: null });
  }
});
