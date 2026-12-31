/*
===============================================================================
 Family Chalk Planner | Tests | Browser | app-pages.spec.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Updated:   2026-12-30

 Purpose:
     The new screens (React): the meal plan, reminders, timers, the
     pantry, reward jars and chores, on a phone, a family screen and the
     wall; the ☰ menu and favorites.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    The new screens (React + TypeScript): meal
                        colby     plan, reminders, timers, pantry, jars and
                        claude    chores.

                                  Settings (new screen), and an emoji font
                                  Chrome-based tablets can show.

                                  The board in React (wall view, next/board):
                                  month, events, art, notes column; sharp at
                                  4K.

                                  The new board: the family's style, each
                                  month's title and holiday border, polaroids,
                                  drawn jars.

                                  ... and 4 more (the board rebuilt in React
                                  and TypeScript)

 0.14.0    2026-11-07   joshua    More and pins on a phone; the cork and its
                        claude    drawer on a family screen.

                                  A month title in one of the new fonts.

 0.14.1    2026-11-08   joshua    Clipart in two styles is saved and still
                        claude    there after a reload.

 0.15.0    2026-11-08   joshua    A family screen sent to Settings gets back to
                        claude    the calendar.

 0.16.0    2026-11-11   joshua    Turning; colors just for this month.
                        claude

 0.16.1    2026-11-11   joshua    A style just for this month.
                        claude

 0.16.2    2026-11-11   joshua    The garland set in the clipart.
                        claude

 0.17.0    2026-11-14   joshua    Pictures: a picture by searching and its
                        claude    other looks; the garland as a pack.

 1.1.0    2026-11-17   joshua    Calendar lines are on the board style's
                        claude    Lines tab.
                                  Waits for 'Tap the board' before putting up
                                  the second picture (on a slow machine the
                                  tap could land before the Pictures card had
                                  closed).

 1.2.0    2026-11-21   joshua    Settings: finds the Calendar card by its
                        claude    heading (other cards mention the calendar).
                                  Swiping the slideshow. ⚙️ Settings as a card
                                  over the board. Pinning: a long press on a
                                  tile. A family screen's Settings.

 1.3.0    2026-11-26   joshua    The overnight hours on chosen days, and
                        claude    another time.

 1.3.0    2026-11-28   joshua    📷 Albums.
                        claude

 1.4.0     2026-11-28   joshua    A timer until a time, with its ring, and big
                        claude    on a kid's tablet.

                                  A chalk note from a phone, on the wall.

                                  The overnight hours are off again after each
                                  test.

 1.5.0    2026-12-05   joshua    Settings lists 🍎 School lunch and
                        claude    🏠 Home Assistant.

 1.6.0    2026-12-13   joshua    Settings lists 🏷️ Section names and ✍️
                        claude    Writing in the days.
                                  ↻ Every month carries one part of a month's
                                  style over.
                                  📆 The outlook on a small tablet and a phone,
                                  each month in its own style.

 1.7.0     2026-12-23   joshua    🙋 I'm… in Settings.
                        claude
 1.7.0     2026-12-30   joshua    The outlook's event is looked for in this
                        claude    month (near its end, the next shows it too).
===============================================================================
*/

import { test, expect, thisMonth, longPress } from './fixtures.ts';

const noSideScroll = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

// a test that turns the overnight hours on and stops partway leaves them off again (the slideshow would cover
// the screens in the next tests)
test.afterEach(async ({ board }) => {
  await board.admin.post('/api/photos/settings', { night: false });
});

test('meal plan: plan a meal on a day, tick it off; the wall only shows it', async ({ as, board }) => {
  const phone = await as('phone', { path: '/meals' });
  await expect(phone.locator('h2')).toHaveText('Meal plan');
  await phone.getByRole('button', { name: '+ Meal' }).click();
  await phone.getByLabel('What’s for dinner').fill('Tacos');
  await phone.getByLabel('Day').selectOption('fri');
  await phone.getByRole('button', { name: 'Save' }).click();
  const friday = phone.locator('section', { has: phone.locator('h3', { hasText: 'Friday' }) });
  await expect(friday.getByRole('button', { name: 'Tacos', exact: true })).toBeVisible();
  await friday.getByRole('button', { name: 'Tacos', exact: true }).click();
  await expect(friday.getByRole('button', { name: 'Tacos', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const meals = await (await board.admin.api('/api/meals')).json();
  expect(meals.items.find(m => m.t === 'Tacos')).toMatchObject({ day: 'fri', done: true });
  expect(await noSideScroll(phone)).toBe(true);
  // the wall sees it, live, but can't change it
  const wall = await as('wall', { path: '/meals' });
  await expect(wall.getByRole('button', { name: 'Tacos', exact: true })).toBeDisabled();
  await expect(wall.getByRole('button', { name: '+ Meal' })).toHaveCount(0);
  await board.admin.post('/api/meals/item', { meal: { t: 'Soup', day: 'mon' } });
  await expect(wall.getByText('Soup')).toBeVisible();
  expect(phone.errors.concat(wall.errors)).toEqual([]);
});

test('reminders: one until it’s done, and one at a time every day', async ({ as }) => {
  const fam = await as('family', { path: '/reminders' });
  await fam.getByRole('button', { name: '+ Reminder' }).click();
  await fam.getByLabel('Remind us to…').fill('Library books');
  await fam.getByRole('button', { name: 'Save' }).click();
  await fam.getByRole('button', { name: '+ Reminder' }).click();
  await fam.getByLabel('Remind us to…').fill('Vitamins');
  await fam.getByRole('radio', { name: 'At a time' }).click();
  await fam.getByLabel('Time', { exact: true }).fill('07:30');
  await fam.getByRole('button', { name: 'Save' }).click();
  await expect(fam.getByText('7:30am · every day')).toBeVisible();
  await fam.locator('.check', { hasText: 'Library books' }).click();
  await expect(fam.locator('.check', { hasText: 'Library books' })).toHaveAttribute('aria-pressed', 'true');
  expect(fam.errors).toEqual([]);
});

test("a timer until a time (“until we leave”): a shrinking chalk ring, big on a kid's tablet", async ({
  as,
  board
}) => {
  const phone = await as('phone', { path: '/timers' });
  await phone.getByRole('button', { name: '+ Timer' }).click();
  await phone.getByLabel('What for').fill('We leave');
  await phone.getByRole('radio', { name: 'Until a time' }).click();
  // half an hour from now on this screen's clock
  const at = await phone.evaluate(() => {
    const d = new Date(Date.now() + 30 * 60e3);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  await phone.locator('#tUntil').fill(at);
  await phone.getByRole('button', { name: 'Start' }).click();
  const card = phone.locator('.timer', { hasText: 'We leave' });
  await expect(card.locator('.tleft')).toHaveText(/^(30:00|29:\d\d)$/);
  await expect(card.locator('.tring .left')).toHaveCSS('stroke-dasharray', /^\d/); // the ring, nearly whole
  try {
    const kid = await as('kid:kid1');
    await expect(kid.locator('#runningTimers')).toContainText('We leave');
    await expect(kid.locator('#runningTimers .tringt')).toHaveText(/^(30:00|29:\d\d)$/);
    expect(kid.errors.concat(phone.errors)).toEqual([]);
  } finally {
    const t = (await (await board.admin.api('/api/timers')).json()).items.find(x => x.name === 'We leave');
    await board.admin.post('/api/timers/item/delete', { id: t.id });
  }
});

test('a chalk note from a phone: words and a drawing, on the wall; wiped with ✕', async ({ as }) => {
  const phone = await as('phone', { path: '/note' });
  await phone.locator('#noteText').fill('Back at 6');
  await phone.getByRole('radio', { name: 'Pink' }).click();
  await phone.locator('#notePad').scrollIntoViewIfNeeded(); // (the mouse only reaches what's on the screen)
  const pad = (await phone.locator('#notePad').boundingBox())!;
  await phone.mouse.move(pad.x + 20, pad.y + 20);
  await phone.mouse.down();
  await phone.mouse.move(pad.x + pad.width / 2, pad.y + pad.height / 2, { steps: 5 });
  await phone.mouse.move(pad.x + pad.width - 20, pad.y + 20, { steps: 5 });
  await phone.mouse.up();
  await expect(phone.locator('#notePad path')).toHaveCount(1);
  await phone.locator('#noteSend').click();
  await expect(phone.locator('#noteList')).toContainText('Back at 6');
  await expect(phone.locator('#noteText')).toHaveValue('');
  const wall = await as('wall');
  const note = wall.locator('#chalkNote');
  await expect(note).toContainText('Back at 6');
  await expect(note.locator('svg path')).toHaveCount(1);
  await expect(note.locator('.noteart')).toHaveCSS('color', 'rgb(246, 179, 203)');
  // the wall only shows them
  expect(
    await wall.evaluate(() =>
      fetch('api/chalknotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
        body: JSON.stringify({ text: 'hi' })
      }).then(r => r.status)
    )
  ).toBe(403);
  await phone.getByRole('button', { name: 'Wipe it' }).click();
  await expect(note).toHaveCount(0);
  expect(phone.errors.concat(wall.errors)).toEqual([]);
});

test('timers: shared by every screen; one that ends is marked done', async ({ as, board }) => {
  const phone = await as('phone', { path: '/timers' });
  await phone.getByRole('button', { name: '+ Timer' }).click();
  await phone.getByLabel('What for').fill('Pasta');
  await phone.getByRole('button', { name: '10 min' }).click();
  await phone.getByRole('button', { name: 'Start' }).click();
  await expect(phone.locator('.timer', { hasText: 'Pasta' }).locator('.tleft')).toHaveText(/^(10:00|9:5\d)$/);
  const wall = await as('wall', { path: '/timers' });
  await expect(wall.locator('.timer', { hasText: 'Pasta' })).toBeVisible();
  await phone.getByRole('button', { name: 'Pause' }).click();
  await expect(phone.locator('.timer.paused')).toBeVisible();
  // a short one, started elsewhere: every open screen counts it down, and it ends
  await board.admin.post('/api/timers/item', {
    timer: { name: 'Eggs', duration: 60000, state: 'running', endsAt: Date.now() + 1500 }
  });
  await expect(wall.locator('.timer', { hasText: 'Eggs' }).locator('.tleft')).toHaveText('Done!', { timeout: 8000 });
  await expect
    .poll(async () => (await (await board.admin.api('/api/timers')).json()).items.find(t => t.name === 'Eggs').state)
    .toBe('done');
  expect(phone.errors.concat(wall.errors)).toEqual([]);
});

test('pantry: add, find, use up', async ({ as }) => {
  const fam = await as('family', { path: '/pantry' });
  for (const [name, loc] of [
    ['Rice', 'pantry'],
    ['Milk', 'fridge']
  ]) {
    await fam.getByRole('button', { name: '+ Add' }).click();
    await fam.getByLabel('What').fill(name);
    await fam.getByLabel('Where').selectOption(loc);
    await fam.getByRole('button', { name: 'Save' }).click();
  }
  await expect(fam.locator('section', { hasText: 'Fridge' }).getByText('Milk')).toBeVisible();
  await fam.getByLabel('Find').fill('ric');
  await expect(fam.getByText('Milk')).toHaveCount(0);
  await fam.getByRole('button', { name: /Rice/ }).click();
  await fam.getByRole('button', { name: 'Used it up' }).click();
  await expect(fam.getByText('Rice')).toHaveCount(0);
});

test('reward jars: pieces go in from a family screen', async ({ as, board }) => {
  await board.admin.post('/api/jars', {
    jars: [{ id: 'nora', name: 'Nora', pieces: ['heart', 'star'], count: 0, goal: 5 }]
  });
  const fam = await as('family', { path: '/jars' });
  await fam.getByRole('button', { name: 'Add a heart' }).click();
  await fam.getByRole('button', { name: 'Add a star' }).click();
  await expect(fam.locator('.jar h3')).toContainText('2 of 5');
  expect((await (await board.admin.api('/api/jars')).json())[0].items).toEqual(['heart', 'star']);
});

test('chores (new screen): a phone ticks one off; a kid’s tablet sees only theirs', async ({ as, board }) => {
  await board.admin.post('/api/chores/save', { example: true });
  const phone = await as('phone', { path: '/chores' });
  await expect(phone.locator('#chores h2')).toHaveText('Chores');
  await phone.locator('.chitem', { hasText: 'Quick living room pickup' }).click();
  await expect(phone.locator('.chitem', { hasText: 'Quick living room pickup' })).toHaveClass(/done/);
  expect(await noSideScroll(phone)).toBe(true);
  // and back, for the other tests
  await phone.locator('.chitem', { hasText: 'Quick living room pickup' }).click();
  await expect(phone.locator('.chitem', { hasText: 'Quick living room pickup' })).not.toHaveClass(/done/);
  const kid = await as('kid:kid1', { path: '/chores' });
  await expect(kid.locator('#chores h2')).toHaveText('Kid 1’s chores');
  await expect(kid.locator('#chCols .chcol h3').first()).toContainText('Just me');
  await expect(kid.locator('.chitem', { hasText: 'Wipe kitchen counters' })).toHaveCount(0);
});

test('changing the chores (new screen): add one for the kids, each their own', async ({ as, board }) => {
  await board.admin.post('/api/chores/save', { example: true });
  const page = await as('tablet', { path: '/chores' });
  await page.locator('#chEdit').click();
  await expect(page.locator('#chedmodal')).toBeVisible();
  await page.getByRole('radio', { name: 'Every week' }).click();
  await page.locator('#chedAddC').click();
  await page.keyboard.type('Water the plants');
  const row = page.locator('#chedList .chedc').last();
  await row.locator('.who .seg', { hasText: 'Kid 1' }).click();
  await row.locator('.who .seg', { hasText: 'Kid 2' }).click();
  await row.locator('.who .seg', { hasText: 'Each does their own' }).click();
  await page.locator('#chedSave').click();
  await expect(page.locator('#chedmodal')).toHaveCount(0);
  const c = (await (await board.admin.api('/api/chores')).json()).chores.find(x => x.title === 'Water the plants');
  expect(c).toMatchObject({ every: 'week', who: ['kid1', 'kid2'], each: true });
});

test('More (a phone): every page; 📌 pins one to the tab bar; signed out, a phone is asked to sign in', async ({
  as
}) => {
  const phone = await as('phone', { path: '/timers' });
  await expect(phone.locator('#menuBtn')).toHaveCount(0); // the pages are in the tab bar
  await phone.locator('#moreBtn').click();
  const menu = phone.locator('#menuPanel');
  await expect(menu.locator('#tile-timers')).toHaveAttribute('aria-current', 'page');
  await longPress(phone, '#tile-meals'); // press and hold: pinned
  await expect(menu.locator('#tile-meals .pinned')).toBeVisible();
  await expect(menu.locator('.mnote')).toContainText('Meal plan is pinned');
  await menu.locator('#tile-pantry').click();
  await expect(phone).toHaveURL(/\/pantry$/);
  await expect(menu).toHaveCount(0);
  // the pinned page is a tab now; going there doesn't load a new page
  const loads = await phone.evaluate(() => performance.getEntriesByType('navigation').length);
  await phone.locator('#tabbar a', { hasText: 'Meals' }).click();
  await expect(phone).toHaveURL(/\/meals$/);
  await expect(phone.locator('#tabbar a', { hasText: 'Meals' })).toHaveAttribute('aria-current', 'page');
  expect(await phone.evaluate(() => performance.getEntriesByType('navigation').length)).toBe(loads);
  await phone.goBack();
  await expect(phone).toHaveURL(/\/pantry$/);
  const fav = await phone.evaluate(async () => (await fetch('api/favorites')).json());
  expect(fav.items).toEqual(['meals']);
  const out = await as('phone-signed-out', { path: '/meals' });
  await expect(out.locator('#signpad')).toBeVisible();
  await expect(out.getByRole('button', { name: 'Sign in' })).toBeVisible();
});

test('a family screen: the cork on every page, the calendar tools in a drawer', async ({ as }) => {
  const fam = await as('family');
  // a reminder or timer from the other tests may pop up first: close it
  for (let i = 0; i < 3 && (await fam.locator('.scrim').count()); i++) await fam.keyboard.press('Escape');
  const cork = fam.locator('.cork');
  await expect(cork.locator('a', { hasText: 'Calendar' })).toHaveAttribute('aria-current', 'page');
  await expect(fam.locator('#drawBtn')).not.toBeInViewport(); // tucked away until ✏️ Edit the calendar
  await fam.locator('#editBtn').click();
  await expect(fam.locator('#drawBtn')).toBeInViewport();
  await fam.locator('#doneBtn').click();
  await expect(fam.locator('#drawBtn')).not.toBeInViewport();
  await fam.locator('#menuBtn').click();
  await fam.locator('#menuPanel').getByRole('link', { name: 'Meal plan' }).click();
  await expect(fam).toHaveURL(/\/meals$/);
  const bar = fam.locator('.corkbar');
  await expect(bar.locator('a', { hasText: 'Meal plan' })).toHaveAttribute('aria-current', 'page');
  await expect(bar.locator('.corktools button', { hasText: 'Meal' })).toBeVisible(); // the page's own button
  await bar.locator('a', { hasText: 'Calendar' }).click();
  await expect(fam).toHaveURL(/\/edit$/);
  expect(fam.errors).toEqual([]);
});

test('settings (new screen): hide a holiday and bring it back; the slideshow; the right-hand column', async ({
  as,
  board
}) => {
  const page = await as('tablet', { path: '/settings' });
  await expect(page.locator('h2')).toHaveText('Settings');
  const hol = page.locator('.hols .seg', { hasText: 'Thanksgiving' });
  await hol.click();
  await expect(hol).toHaveAttribute('aria-pressed', 'false');
  await expect
    .poll(
      async () =>
        (await (await board.admin.api('/api/holidays')).json()).holidays.find(h => h.title === 'Thanksgiving').off
    )
    .toBe(true);
  await hol.click();
  await expect(hol).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Overnight hours on the wall and family screens').check();
  await page.getByLabel('With the temperature').check();
  await expect.poll(async () => (await (await board.admin.api('/api/photos')).json()).cfg.showTemp).toBe(true);
  const cfgNow = async () => (await (await board.admin.api('/api/photos')).json()).cfg;
  // which album shows where: the slideshow from the second album, and December's of its own
  await page.getByLabel('In the slideshow').selectOption('trip');
  await expect.poll(async () => (await cfgNow()).slides).toBe('trip');
  await page.locator('#addMonthAlbum').click();
  await expect.poll(async () => (await cfgNow()).months).toEqual({ 12: 'trip' });
  await page.getByRole('button', { name: 'No album of its own for December' }).click();
  await expect.poll(async () => (await cfgNow()).months).toEqual({});
  await page.getByLabel('In the slideshow').selectOption('');
  await expect.poll(async () => (await cfgNow()).slides ?? '').toBe('');
  // the overnight hours: on chosen days, and another time (weekdays while everyone's out)
  const sunday = page.getByRole('group', { name: 'On' }).first().getByRole('button', { name: 'Sunday' });
  await sunday.click();
  await expect.poll(async () => (await cfgNow()).days).toEqual([1, 2, 3, 4, 5, 6]);
  await page.locator('#addHours').click();
  await expect.poll(async () => (await cfgNow()).more).toEqual([{ from: '09:00', to: '15:00', days: [1, 2, 3, 4, 5] }]);
  await page.getByRole('button', { name: 'Remove the time from 09:00 until 15:00' }).click();
  await expect.poll(async () => (await cfgNow()).more).toEqual([]);
  await sunday.click(); // (every day again)
  await expect.poll(async () => (await cfgNow()).days).toEqual([0, 1, 2, 3, 4, 5, 6]);
  await page.locator('#notesScope-board').click(); // (every screen's)
  await page
    .locator('#notes-month')
    .getByRole('button', { name: /Reward jars/ })
    .click();
  await page
    .locator('#notes-month')
    .getByRole('button', { name: /Reminders/ })
    .click();
  await expect
    .poll(async () => (await (await board.admin.api('/api/extras')).json()).notes.pages)
    .toEqual(['info', 'meals', 'reminders']);
  // put things back for the other tests (the night slideshow would cover the screens)
  await page.getByLabel('Overnight hours on the wall and family screens').uncheck();
  await expect.poll(async () => (await (await board.admin.api('/api/photos')).json()).cfg.night).toBe(false);
  await page
    .locator('#notes-month')
    .getByRole('button', { name: /Reminders/ })
    .click();
  await page
    .locator('#notes-month')
    .getByRole('button', { name: /Reward jars/ })
    .click();
  await expect
    .poll(async () => (await (await board.admin.api('/api/extras')).json()).notes.pages)
    .toEqual(['info', 'meals', 'jars']);
  expect(page.errors).toEqual([]);
});

test('🗒️ Notes column in ⚙️ Settings: this screen’s own on the month and the week, or every screen’s', async ({
  as,
  board
}) => {
  const page = await as('tablet', { path: '/settings' });
  const extras = async () => (await (await board.admin.api('/api/extras')).json()).notes;
  const mine = async () => page.evaluate(async () => (await fetch('api/notescol')).json());
  // this screen's (the default): the week's pages, and the month off
  await page
    .locator('#notes-week')
    .getByRole('button', { name: /Reward jars/ })
    .click();
  await page
    .locator('#notes-week')
    .getByRole('button', { name: /Chores/ })
    .click();
  await expect.poll(async () => (await mine()).week?.pages).toEqual(['info', 'meals', 'chores']);
  await page.locator('#notesOn-month').uncheck();
  await expect.poll(async () => (await mine()).month?.on).toBe(false);
  await expect(page.locator('#notes-month .segs button.seg[aria-pressed]')).toHaveCount(0);
  expect(await extras()).toMatchObject({ pages: ['info', 'meals', 'jars'], on: { month: true, week: true } });
  // this tablet's board: no Notes column on the month, and the calendar takes its room; the wall still has it
  const tab = await as('tablet');
  await expect(tab.locator('.slate .cal')).toBeVisible();
  await expect(tab.locator('.slate .notes')).toHaveCount(0);
  expect((await tab.locator('.slate .cal').boundingBox())!.width).toBeGreaterThan(
    (await tab.locator('.slate').boundingBox())!.width * 0.9
  );
  if (process.env.NOTES_SHOT) await tab.screenshot({ path: process.env.NOTES_SHOT });
  const wall = await as('wall');
  await expect(wall.locator('.slate .notes')).toBeVisible();
  // every screen's: the week off for the board (this tablet has its own week, so it keeps it)
  await page.locator('#notesScope-board').click();
  await page.locator('#notesOn-week').uncheck();
  await expect.poll(async () => (await extras()).on).toEqual({ month: true, week: false });
  await page.locator('#notesOn-week').check();
  await expect.poll(async () => (await extras()).on).toEqual({ month: true, week: true });
  // put things back for the other tests
  await page.locator('#notesScope-screen').click();
  await page.locator('#notesReset-month').click();
  await page.locator('#notesReset-week').click();
  await expect.poll(mine).toEqual({ month: null, week: null });
  await expect(tab.locator('.slate .notes')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('📅 Just the month: one tick in This screen takes the month’s Notes column off this screen', async ({ as }) => {
  const page = await as('tablet', { path: '/settings' });
  const mine = async () => page.evaluate(async () => (await fetch('api/notescol')).json());
  await page.locator('#justMonth').check();
  await expect.poll(async () => (await mine()).month?.on).toBe(false);
  const tab = await as('tablet');
  await expect(tab.locator('.slate .cal')).toBeVisible();
  await expect(tab.locator('.slate .notes')).toHaveCount(0);
  // unticked: the board's again
  await page.locator('#justMonth').uncheck();
  await expect.poll(async () => (await mine()).month).toBe(null);
  await expect(tab.locator('.slate .notes')).toBeVisible();
  expect(page.errors.concat(tab.errors)).toEqual([]);
});

test('⚙️ Settings on a computer: a card over the board, its parts down the side; ✕ goes back', async ({
  as,
  board
}) => {
  const LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
  const page = await as('admin', { context: { viewport: { width: 1920, height: 1080 }, userAgent: LINUX } });
  await page.locator('#menuBtn').click();
  await page.locator('#menuPanel a[href="settings"]').click();
  const card = page.locator('#settingsCard');
  await expect(card).toBeVisible();
  await expect(page).toHaveURL(/\/edit$/); // still on the board, under the card
  // the admin's parts, the first one open
  await expect(card.getByRole('tab')).toHaveText([
    '📅 Calendar',
    '🎉 Holidays',
    '🎂 Birthdays',
    '🍎 School lunch',
    '🏠 Home Assistant',
    '📷 Photos',
    '🌙 Overnight hours',
    '🗑️ Trash',
    '🗒️ Notes column',
    '🗓️ Week',
    '🏷️ Section names',
    '✍️ Writing in the days',
    '🖥️ This screen',
    '🙋 I’m…'
  ]);
  await expect(card.getByRole('tabpanel')).toContainText('Showing “Family”');
  // a switch and a slider save
  await card.locator('#setTab-hours').click(); // 🌙 Overnight hours: on
  const night = card.getByRole('tabpanel').getByRole('checkbox', { name: /Overnight hours/ });
  await night.click();
  await expect(night).toBeChecked();
  await card.locator('#setTab-photos').click(); // the slideshow's look
  const every = card.getByRole('slider', { name: 'Next photo every' });
  await every.fill('45');
  await expect.poll(async () => (await (await board.admin.api('/api/photos')).json()).cfg.every).toBe(45);
  await board.admin.post('/api/photos/settings', { night: false, every: 20 });
  // the week starts on today, from its own part
  await card.locator('#setTab-week').click();
  await card.getByRole('radio', { name: /Today/ }).click();
  await expect.poll(async () => (await (await board.admin.api('/api/weekfrom')).json()).from).toBe('today');
  await board.admin.post('/api/weekfrom', { from: 'board' });
  await card.locator('.closex').first().click();
  await expect(card).toHaveCount(0);
  await expect(page.locator('#grid')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('a family screen: everything but the calendar and trash day (Month title and Settings too)', async ({
  as,
  board
}) => {
  const LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
  const fam = await as('family', { context: { viewport: { width: 1920, height: 1080 }, userAgent: LINUX } });
  await fam.locator('#editBtn').click();
  await expect(fam.locator('#titleBtn')).toBeVisible();
  await fam.locator('#doneBtn').click();
  await fam.locator('#menuBtn').click();
  await fam.locator('#tile-settings').click();
  const card = fam.locator('#settingsCard');
  await expect(card.getByRole('tab')).toHaveText([
    '🎉 Holidays',
    '🎂 Birthdays',
    '🍎 School lunch',
    '📷 Photos',
    '🌙 Overnight hours',
    '🗒️ Notes column',
    '🗓️ Week',
    '🏷️ Section names',
    '✍️ Writing in the days',
    '🖥️ This screen'
  ]);
  await card.locator('#setTab-birthdays').click();
  const cake = card.getByRole('tabpanel').getByRole('checkbox').first();
  const was = await cake.isChecked();
  await cake.click();
  await expect.poll(async () => (await (await board.admin.api('/api/birthdays')).json()).cake).toBe(!was);
  await board.admin.post('/api/birthdays', { cake: was });
  expect(fam.errors).toEqual([]);
});

test('settings for an admin: the calendar and trash day', async ({ as, board }) => {
  const page = await as('admin', { path: '/settings' });
  // (the Calendar card itself: other cards mention the calendar too)
  const cal = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Calendar', exact: true }) });
  await expect(cal).toContainText('Showing “Family”');
  await page.getByLabel('Trash pickup').selectOption('4');
  await expect.poll(async () => (await (await board.admin.api('/api/extras')).json()).bins.day).toBe(4);
  await page.getByLabel('Trash pickup').selectOption('2');
});

test('the board (new screen, wall): the month, its events and art, sharp on a 4K wall', async ({ as, board }) => {
  const { ym, date } = thisMonth();
  const added = (title: string) =>
    board.admin
      .post('/api/events', { title, date, allDay: true })
      .then(r => r.json())
      .then(j => j.href as string);
  const hrefs = [await added('Piano recital')];
  const { id: artId } = await (
    await board.admin.post('/api/art', { ym, stroke: { c: '#F6B3CB', w: 6, p: [300, 300, 340, 260, 380, 300] } })
  ).json();
  for (const size of [
    { viewport: { width: 1920, height: 1080 } },
    { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 }
  ]) {
    const wall = await as('wall', { path: '/', context: size });
    await expect(wall.locator(`#grid [data-date="${date}"]`)).toContainText('Piano recital');
    await expect(wall.locator('.artSvg .lines g')).toHaveCount(1);
    const box = await wall.locator('#board').boundingBox();
    expect(Math.round(box!.width)).toBe(1920); // fills the screen (as wide as it can go)
    // the surface is painted for the screen: 2 board pixels per screen pixel... times the pixel ratio
    const w = await wall.evaluate(async () => {
      const m = /url\("?(.*?)"?\)$/.exec(getComputedStyle(document.getElementById('stage')!).backgroundImage);
      const img = new Image();
      img.src = m![1];
      await img.decode();
      return img.naturalWidth;
    });
    expect(w).toBeGreaterThanOrEqual(1252 * 1.5 * (size.deviceScaleFactor || 1));
    expect(wall.errors).toEqual([]);
  }
  // live: a change shows up without reloading
  const wall = await as('wall', { path: '/' });
  hrefs.push(await added('Book fair'));
  await expect(wall.locator(`#grid [data-date="${date}"]`)).toContainText('Book fair');
  // tidy up: today stays free for the other tests
  for (const href of hrefs) await board.admin.post('/api/events/delete', { ref: { href }, origDate: date });
  await board.admin.post('/api/art/delete', { ym, ids: [artId] });
  await expect(wall.locator(`#grid [data-date="${date}"]`)).not.toContainText('Book fair');
});

test('the board (new screen): the style, the month’s title and border, the jars, all live', async ({ as, board }) => {
  const { ym } = thisMonth();
  const wall = await as('wall', { path: '/' });
  await expect(wall.locator('#monthName .mn')).toBeVisible();
  // the family picks a style: today's mark and the lines change on the wall without reloading
  await board.admin.post('/api/theme', { p: 'pastel', o: {} });
  await expect(wall.locator('.ringAt .ring path')).toHaveAttribute('d', /^M23 38.5/); // the heart
  // the month's own title and a holiday border
  await board.admin.post('/api/meta', { ym, title: { f: 3, c: '#9CC9E6', o: null, z: 80 } });
  await expect
    .poll(() => wall.locator('#monthName .mn').evaluate(e => getComputedStyle(e).fontFamily))
    .toContain('Pacifico');
  await expect(wall.locator('#monthName')).toHaveClass(/noout/);
  await board.admin.post('/api/border', { ym, border: { items: ['gi-pumpkin'], color: '#E8A35C', size: 'm' } });
  await expect.poll(() => wall.locator('.borderLayer img').count()).toBeGreaterThan(20);
  // a jar, drawn
  const jars = await (await board.admin.api('/api/jars')).json();
  await board.admin.post('/api/jars', {
    jars: [{ id: 'j1', name: 'Stars', pieces: ['star'], items: ['star', 'star', 'star'], count: 3, goal: 10 }]
  });
  await expect(wall.locator('.jars .jar svg.jarart .pc')).toHaveCount(3);
  expect(wall.errors).toEqual([]);
  // put things back
  await board.admin.post('/api/jars', { jars });
  await board.admin.post('/api/border', { ym, border: null });
  await board.admin.post('/api/meta', { ym, title: null });
  await board.admin.post('/api/theme', { p: 'classic', o: {} });
  await expect(wall.locator('.borderLayer')).toHaveCount(0);
});

test('the board (new screen, wall): a tap shows the day, the photo frame, the slideshow, reminders and timers', async ({
  as,
  board
}) => {
  const { date } = thisMonth();
  // no reminders left from other tests popping up over the board
  for (const r of (await (await board.admin.api('/api/reminders')).json()).items)
    await board.admin.post('/api/reminders/item/delete', { id: r.id });
  const wall = await as('wall', { path: '/' });
  // tap a day: everything on it, big; any tap closes it
  const href = (await (await board.admin.post('/api/events', { title: 'Dentist', date, allDay: true })).json())
    .href as string;
  await expect(wall.locator(`#grid [data-date="${date}"]`)).toContainText('Dentist');
  const cell = await wall.locator(`#grid [data-date="${date}"]`).boundingBox();
  await wall.mouse.click(cell!.x + cell!.width / 2, cell!.y + cell!.height - 6);
  await expect(wall.locator('#dayView')).toContainText('Dentist');
  await wall.mouse.click(10, 10);
  await expect(wall.locator('#dayView')).toHaveCount(0);
  await board.admin.post('/api/events/delete', { ref: { href }, origDate: date });
  // a double tap: the photo frame; a tap on it goes back to the calendar
  await wall.waitForTimeout(1000);
  await wall.mouse.dblclick(cell!.x + 20, cell!.y + 40);
  await expect(wall.locator('#slides')).toHaveClass(/on/);
  await expect(wall.locator('#slides .sl.on .tile img.fg').first()).toBeVisible();
  await expect(wall.locator('#slides .clock b')).toHaveText(/^\d{1,2}:\d\d/);
  await wall.waitForTimeout(1600);
  await wall.mouse.click(400, 400);
  await expect(wall.locator('#slides')).not.toHaveClass(/on/);
  // a reminder whose time has come pops up; a timer that's done shows a banner
  const rem = await (
    await board.admin.post('/api/reminders/item', {
      reminder: { title: 'Take out the recycling', mode: 'time', time: '00:00', repeat: 'once' }
    })
  ).json();
  await expect(wall.locator('#remAlert')).toContainText('Take out the recycling', { timeout: 15000 });
  await wall.locator('#remAlert').getByRole('button', { name: 'OK' }).click();
  await expect(wall.locator('#remAlert')).toHaveCount(0);
  const tm = await (
    await board.admin.post('/api/timers/item', {
      timer: { name: 'Cookies', duration: 60000, state: 'done', doneAt: Date.now() }
    })
  ).json();
  await expect(wall.locator('.timerdone')).toContainText('Cookies is done!');
  await wall.locator('.timerdone button', { hasText: 'Cookies' }).click({ force: true }); // it pulses, so it's never "stable"
  await expect(wall.locator('.timerdone button', { hasText: 'Cookies' })).toHaveCount(0);
  expect(wall.errors).toEqual([]);
  for (const r of rem.items) await board.admin.post('/api/reminders/item/delete', { id: r.id });
  for (const t of tm.items) await board.admin.post('/api/timers/item/delete', { id: t.id });
});

test('the slideshow: a swipe goes on to the next photos, and back to the last ones; it stays on', async ({ as }) => {
  const wall = await as('wall', { path: '/?slides' });
  await expect(wall.locator('#slides')).toHaveClass(/on/);
  const shown = () =>
    wall
      .locator('#slides .sl.on .tile')
      .evaluateAll(ts =>
        ts.map(t => (t as HTMLElement).style.cssText + (t.querySelector('img.fg')?.getAttribute('src') || '')).join('|')
      );
  await expect.poll(shown).not.toBe('');
  await expect(wall.locator('#slides .sl.on .tile img.fg').first()).toBeVisible();
  const first = await shown();
  const swipe = async (from: number, to: number) => {
    await wall.mouse.move(from, 400);
    await wall.mouse.down();
    await wall.mouse.move((from + to) / 2, 405);
    await wall.mouse.move(to, 410);
    await wall.mouse.up();
  };
  await swipe(900, 300); // right to left: the next photos
  await expect.poll(async () => (await wall.locator('#slides .sl').count()) === 2 && (await shown()) !== '').toBe(true);
  await expect(wall.locator('#slides')).toHaveClass(/on/); // a swipe isn't a tap
  await wall.waitForTimeout(600);
  await swipe(300, 900); // left to right: back to the first
  await expect.poll(shown).toBe(first);
  await expect(wall.locator('#slides')).toHaveClass(/on/);
  expect(wall.errors).toEqual([]);
});

test('the board (new screen, wall): the slideshow with today’s extras, in the side panel', async ({ as, board }) => {
  await board.admin.post('/api/photos/settings', { showTemp: true, showEvents: true, sidePanel: true });
  const wall = await as('wall', { path: '/?slides' });
  await expect(wall.locator('#slides')).toHaveClass(/sidepanel-on/);
  await expect(wall.locator('#slides .slide-sidebar .sinfo')).toContainText('Today’s weather');
  await expect(wall.locator('#slides .slide-sidebar .sinfo')).toContainText('Today’s events');
  await expect(wall.locator('#slides .sl.on .tile').first()).toBeVisible();
  expect(wall.errors).toEqual([]);
  await board.admin.post('/api/photos/settings', { showTemp: false, showEvents: false, sidePanel: false });
});

test('the board (new screen, tablet): add an event, change it, delete it', async ({ as, board }) => {
  const { date, ym } = thisMonth();
  const t = await as('tablet', { path: '/edit' });
  await t.locator('#addBtn').click();
  await t.locator('#evTitle').fill('Field trip');
  await t.locator('#evDate').fill(date);
  await t.locator('#evAllDay').check();
  await t.locator('#evSize').getByRole('radio', { name: 'Large', exact: true }).click();
  await t.locator('#evSheet').getByRole('radio', { name: 'Pink', exact: true }).click();
  await t.locator('#evSave').click();
  const ev = t.locator(`#grid [data-date="${date}"] .ev`, { hasText: 'Field trip' });
  await expect(ev).toHaveClass(/sz-l/);
  await expect(ev).toHaveClass(/allday/);
  // change it: tap it on the board
  await ev.click();
  await expect(t.locator('#evTitle')).toHaveValue('Field trip');
  await t.locator('#evTitle').fill('Field trip (zoo)');
  await t.locator('#evSave').click();
  await expect(t.locator(`#grid [data-date="${date}"]`)).toContainText('Field trip (zoo)');
  // the day list: everything on the day; the event opens from it
  const cell = await t.locator(`#grid [data-date="${date}"]`).boundingBox();
  await t.mouse.click(cell!.x + 20, cell!.y + cell!.height - 6);
  await t
    .locator('#dayView')
    .getByRole('button', { name: /Field trip \(zoo\)/ })
    .click();
  await t.locator('#evDelete').click();
  await expect(t.locator(`#grid [data-date="${date}"]`)).not.toContainText('Field trip');
  // the months go back and forth
  await t.locator('#next').click();
  await expect(t.locator('#monthName .mn')).not.toHaveText(thisMonth().name);
  await t.locator('#prev').click();
  await expect(t.locator('#monthName .mn')).toHaveText(thisMonth().name);
  expect(t.errors).toEqual([]);
  void board;
  void ym;
});

test('the board (new screen, tablet): the month’s title, its border and the board style', async ({ as, board }) => {
  const { ym } = thisMonth();
  const t = await as('tablet', { path: '/edit' });
  await t.locator('#titleBtn').click();
  await t.locator('#titleSheet .fgroups button', { hasText: 'Script' }).click();
  await t.locator('#titleSheet .fontpick .seg').first().click(); // Pacifico, shown on the board at once
  await expect
    .poll(() => t.locator('#monthName .mn').evaluate(e => getComputedStyle(e).fontFamily))
    .toContain('Pacifico');
  await t.locator('#titleSheet').getByRole('button', { name: 'Save' }).click();
  await expect.poll(async () => (await (await board.admin.api(`/api/meta?ym=${ym}`)).json()).title?.f).toBe(3);
  // a new font (after the first 8): saved as its number, drawn in its own face
  await t.locator('#titleBtn').click();
  await t.locator('#titleSheet .fgroups button', { hasText: 'Holidays' }).click();
  await t.locator('#titleSheet .fontpick .seg[title^="Creepster"]').click();
  await expect
    .poll(() => t.locator('#monthName .mn').evaluate(e => getComputedStyle(e).fontFamily))
    .toContain('Creepster');
  await t.locator('#titleSheet').getByRole('button', { name: 'Save' }).click();
  await expect.poll(async () => (await (await board.admin.api(`/api/meta?ym=${ym}`)).json()).title?.f).toBe(42);
  await expect.poll(() => t.evaluate(() => document.fonts.check("400 40px 'Creepster'"))).toBe(true); // served by the board
  // lettering: a white outline like a sticker, with marker streaks
  await t.locator('#titleBtn').click();
  await t.locator('#titleSheet').getByRole('radio', { name: 'White outline' }).click();
  await t.locator('#titleStreaks').check();
  await t.locator('#titleRibbon').check();
  await expect(t.locator('#monthName')).toHaveClass(/ribbon/);
  await expect(t.locator('#monthName')).toHaveClass(/lt-sticker/);
  await expect(t.locator('#monthName')).toHaveClass(/streaks/);
  await t.locator('#titleSheet').getByRole('button', { name: 'Save' }).click();
  await expect
    .poll(async () => {
      const ti = (await (await board.admin.api(`/api/meta?ym=${ym}`)).json()).title;
      return [ti?.l, ti?.s, ti?.b];
    })
    .toEqual(['sticker', true, true]);
  if (process.env.SHOTS) await t.locator('.titlerow').screenshot({ path: process.env.SHOTS + '/lettering.png' });
  await t.locator('#titleBtn').click();
  await t.locator('#titleSheet').getByRole('radio', { name: 'Outline', exact: true }).click();
  await t.locator('#titleStreaks').uncheck();
  await t.locator('#titleRibbon').uncheck();
  await t.locator('#titleSheet').getByRole('button', { name: 'Save' }).click();
  await expect.poll(async () => (await (await board.admin.api(`/api/meta?ym=${ym}`)).json()).title?.l).toBeUndefined();
  await t.locator('#borderBtn').click();
  await t
    .locator('#borderSheet')
    .getByRole('button', { name: /Thanksgiving/ })
    .click();
  await expect.poll(() => t.locator('.borderLayer img').count()).toBeGreaterThan(20);
  await t.locator('#borderSheet').getByRole('button', { name: 'Save' }).click();
  await expect
    .poll(async () => (await (await board.admin.api(`/api/meta?ym=${ym}`)).json()).border?.items.length)
    .toBeGreaterThan(0);
  await t.locator('#styleBtn').click();
  await t.locator('#styleSheet').getByRole('radio', { name: 'All months' }).click();
  await t
    .locator('#styleSheet')
    .getByRole('button', { name: /Pastel/ })
    .click();
  await t.locator('#styleSheet').getByRole('button', { name: 'Save' }).click();
  await expect.poll(async () => (await (await board.admin.api('/api/theme')).json()).p).toBe('pastel');
  expect(t.errors).toEqual([]);
  await board.admin.post('/api/theme', { p: 'classic', o: {} });
  await board.admin.post('/api/border', { ym, border: null, yearly: true });
  await board.admin.post('/api/border', { ym, border: null });
  await board.admin.post('/api/meta', { ym, title: null });
});

test('the board (new screen, tablet): draw, undo and redo, erase, write, select, put up a stamp', async ({
  as,
  board
}) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  const t = await as('tablet', { path: '/edit' });
  const artOf = async () =>
    (await (await board.admin.api(`/api/art?ym=${ym}`)).json()) as { k?: string; s?: string; z?: number; r?: number }[];
  await t.locator('#drawBtn').click();
  const box = (await t.locator('.slate').boundingBox())!;
  const at = (x: number, y: number) => [box.x + (x / 1252) * box.width, box.y + (y / 642) * box.height] as const;
  // a chalk line
  await t.mouse.move(...at(300, 300));
  await t.mouse.down();
  for (let i = 1; i <= 10; i++) await t.mouse.move(...at(300 + i * 20, 300 + (i % 2) * 15));
  await t.mouse.up();
  await expect.poll(async () => (await artOf()).length).toBe(1);
  await expect(t.locator('.slate > .artSvg .lines g')).toHaveCount(1);
  // undo, redo
  await t.locator('#undoBtn').click();
  await expect.poll(async () => (await artOf()).length).toBe(0);
  await t.locator('#redoBtn').click();
  await expect.poll(async () => (await artOf()).length).toBe(1);
  // the eraser rubs it out
  await t.locator('#eraseBtn').click();
  await t.mouse.move(...at(340, 300));
  await t.mouse.down();
  await t.mouse.move(...at(420, 310));
  await t.mouse.up();
  await expect.poll(async () => (await artOf()).length).toBe(0);
  // writing
  await t.locator('#textBtn').click();
  await t.mouse.click(...at(600, 400));
  await t.locator('#tText').fill('Go team!');
  await t.locator('#tSave').click();
  await expect.poll(async () => (await artOf()).find(x => x.k === 't')?.s).toBe('Go team!');
  // select it, make it bigger, erase it
  await t.locator('#selectBtn').click();
  await t.mouse.click(...at(600, 400));
  await expect(t.locator('.selbar')).toBeVisible();
  await t.locator('.selbar').getByRole('button', { name: 'Make bigger' }).click();
  await expect.poll(async () => (await artOf()).find(x => x.k === 't')?.z).toBeGreaterThan(40);
  // turned a little to the right, twice, and back once
  await t.locator('.selbar').getByRole('button', { name: 'Turn right' }).click();
  await t.locator('.selbar').getByRole('button', { name: 'Turn right' }).click();
  await t.locator('.selbar').getByRole('button', { name: 'Turn left' }).click();
  await expect.poll(async () => (await artOf()).find(x => x.k === 't')?.r).toBe(15);
  await expect(t.locator('.slate > .artSvg .lines g[transform^="rotate(15"]')).toHaveCount(1);
  await expect(t.locator('.selGrip.turn')).toBeVisible();
  await t.locator('.selbar').getByRole('button', { name: 'Erase' }).click();
  await expect.poll(async () => (await artOf()).length).toBe(0);
  // a picture, found by searching, put up where she taps; then the same picture in another look (+3)
  await t.locator('#stampsBtn').click();
  const lib = t.locator('#libSheet');
  await lib.locator('.clipq').fill('cake');
  await lib.locator('.ptile .ctile img[src*="/api/clip/birthday-cake"]').first().click();
  await expect(t.locator('.slate .status')).toContainText('Tap the board');
  await t.mouse.click(...at(500, 450));
  await t.locator('#stampsBtn').click();
  await lib.locator('.clipq').fill('cake');
  await lib
    .locator('.ptile', { has: t.locator('img[src*="/api/clip/birthday-cake"]') })
    .locator('.looksn')
    .click();
  await lib.locator('.looks .ctile img[src*="/api/clip/no-birthday-cake"]').click();
  await expect(t.locator('.slate .status')).toContainText('Tap the board'); // (the card has closed: tap now)
  await t.mouse.click(...at(650, 450));
  type Pic = { k?: string; src?: string };
  await expect.poll(async () => ((await artOf()) as Pic[]).filter(x => x.k === 'g').length).toBe(2);
  const pics = ((await artOf()) as Pic[]).filter(x => x.k === 'g').map(x => x.src);
  expect(pics.every(p => /^\/api\/clip\/[a-z0-9-]+\.svg$/.test(p!))).toBe(true);
  expect(pics.some(p => p!.startsWith('/api/clip/no-'))).toBe(true);
  await t.reload();
  await expect(t.locator('.slate img[src*="/api/clip/"]')).toHaveCount(2);
  await t.locator('#drawBtn').click();
  await t.locator('#drawBtn').click(); // done drawing
  await expect(t.locator('#addBtn')).toBeVisible();
  expect(t.errors).toEqual([]);
  await board.admin.post('/api/art/clear', { ym });
});

test('pictures: the garland is a pack of its own, and found by searching', async ({ as }) => {
  const t = await as('tablet', { path: '/edit' });
  await t.locator('#drawBtn').click();
  await t.locator('#stampsBtn').click();
  const lib = t.locator('#libSheet');
  await lib.locator('#pack-garland').click();
  await expect(lib.locator('.ctile img[src*="/api/clip/cp-garland-lights"]').first()).toBeVisible();
  await expect.poll(() => lib.locator('.ptile').count()).toBeGreaterThan(15);
  await lib.locator('#picBack').click();
  await expect(lib.locator('#pack-garland')).toBeVisible();
  // found by searching
  await lib.locator('.clipq').fill('garland');
  await expect(lib.locator('.ctile img[src*="/api/clip/cp-garland"]').first()).toBeVisible();
  expect(t.errors).toEqual([]);
});

test('the board (new screen): a border moves the art on the calendar with the days (saved once)', async ({
  as,
  board
}) => {
  const { ym } = thisMonth();
  await board.admin.post('/api/art/clear', { ym });
  // a line in the middle of the calendar, and one on the Notes column (stays put)
  await board.admin.post('/api/art', { ym, stroke: { c: '#F6B3CB', w: 6, p: [100, 120, 140, 160] } });
  await board.admin.post('/api/art', { ym, stroke: { c: '#F6B3CB', w: 6, p: [1150, 300, 1180, 330] } });
  await board.admin.post('/api/border', { ym, border: { items: ['gi-pumpkin'], color: '#E8A35C', size: 'm' } });
  const t = await as('tablet', { path: '/edit' });
  await expect.poll(async () => (await (await board.admin.api(`/api/meta?ym=${ym}`)).json()).artPad).toBe(32);
  const art = await (await board.admin.api(`/api/art?ym=${ym}`)).json();
  const near = art.find((x: { p: number[] }) => x.p[0] < 600);
  const far = art.find((x: { p: number[] }) => x.p[0] > 1000);
  expect(near.p[0]).toBeGreaterThan(100); // moved in, away from the border
  expect(far.p).toEqual([1150, 300, 1180, 330]);
  expect(t.errors).toEqual([]);
  await board.admin.post('/api/border', { ym, border: null });
  await board.admin.post('/api/art/clear', { ym });
  if (!(await board.admin.api('/api/today')).ok) console.log(board.log().slice(-3000));
});

test('the board (new screen, tablet): zoom in to draw, back to fit; the Notes open their pages', async ({ as }) => {
  const t = await as('tablet', { path: '/edit' });
  const w0 = (await t.locator('#board').boundingBox())!.width;
  await t.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(async () => (await t.locator('#board').boundingBox())!.width).toBeGreaterThan(w0 * 1.2);
  await t.getByRole('button', { name: 'Fit' }).click();
  await expect.poll(async () => Math.round((await t.locator('#board').boundingBox())!.width)).toBe(Math.round(w0));
  await t.locator('.nslot-meals').click();
  await expect(t).toHaveURL(/\/meals$/);
  expect(t.errors).toEqual([]);
});

test('a family screen: the Photos card sends it to ⚙️ Settings → Photos, over the board', async ({ as }) => {
  const LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
  const page = await as('family', { context: { userAgent: LINUX } });
  await page.locator('#editBtn').click();
  await page.locator('#photosBtn').click();
  await page.locator('#photosSheet a[href="settings"]').click();
  await expect(page.locator('#photosSheet')).toHaveCount(0);
  await expect(page.locator('#settingsCard #setTab-photos')).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/\/edit$/); // the board is still there, under it
  await page.locator('#settingsCard .shead .closex').click();
  await expect(page.locator('#grid')).toBeVisible();
});

test('board style: a style and colors just for this month', async ({ as, board }) => {
  const { ym, name } = thisMonth();
  const t = await as('tablet', { path: '/edit' });
  await t.locator('#styleBtn').click();
  await t
    .locator('#styleSheet')
    .getByRole('radio', { name: `${name} only` })
    .click();
  // a style of its own (December in Holiday, the rest as they were)
  await t.locator('#styleSheet .presets button', { hasText: 'Holiday' }).click();
  await t.locator('#styleSheet').getByRole('tab', { name: 'Lines' }).click(); // (on its own tab)
  const lines = t.locator('#styleSheet .threl', { hasText: 'Calendar lines' }).locator('.colors button');
  await lines.nth(2).click();
  const picked = await lines.nth(2).getAttribute('data-color');
  await t.locator('#styleSheet').getByRole('button', { name: 'Save' }).click();
  await expect
    .poll(async () => (await (await board.admin.api(`/api/meta?ym=${ym}`)).json()).look)
    .toMatchObject({ p: 'holiday' });
  const look = (await (await board.admin.api(`/api/meta?ym=${ym}`)).json()).look;
  expect(look.lineC?.toLowerCase()).toBe(picked!.toLowerCase());
  // every other month keeps the board style
  const theme = await (await board.admin.api('/api/theme')).json();
  expect(theme.p).not.toBe('holiday');
  expect(theme.o?.lineC).toBeUndefined();
  await board.admin.post('/api/meta', { ym, look: null });
});

test('board style: ↻ Every month carries one part over to every month, the rest stays this month’s', async ({
  as,
  board
}) => {
  const { ym, name } = thisMonth();
  const before = await (await board.admin.api('/api/theme')).json();
  const t = await as('tablet', { path: '/edit' });
  await t.locator('#styleBtn').click();
  const sheet = t.locator('#styleSheet');
  await expect(sheet.getByRole('radio', { name: `${name} only` })).toHaveAttribute('aria-checked', 'true');
  await sheet.getByRole('tab', { name: 'Events' }).click();
  // two parts just for this month: the holidays' and the all-day events' colors
  const row = (label: string) =>
    sheet.locator('.threl').filter({ has: t.locator('b').getByText(label, { exact: true }) });
  // (colors neither row has yet)
  await row('Holidays').locator('.colors button').nth(10).click();
  const hol = await row('Holidays').locator('.colors button').nth(10).getAttribute('data-color');
  await row('All-day events').locator('.colors button').nth(11).click();
  // the holidays' color for every month: its button goes, the all-day events' stays
  await row('Holidays').getByRole('button', { name: 'Keep Holidays for all months' }).click();
  await expect(row('Holidays').locator('.every')).toHaveCount(0);
  await expect(row('All-day events').locator('.every')).toHaveCount(1);
  // on All months there's nothing to keep: everything there is every month's already
  await sheet.getByRole('radio', { name: 'All months' }).click();
  await expect(sheet.locator('.every')).toHaveCount(0);
  await sheet.getByRole('radio', { name: `${name} only` }).click();
  await expect(row('All-day events').locator('.every')).toHaveCount(1);
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect
    .poll(async () => (await (await board.admin.api('/api/theme')).json()).o?.holC?.toLowerCase())
    .toBe(hol!.toLowerCase());
  // the all-day events', still just this month's (saved just after)
  await expect
    .poll(async () => (await (await board.admin.api(`/api/meta?ym=${ym}`)).json()).look?.alldayC)
    .toBeTruthy();
  const look = (await (await board.admin.api(`/api/meta?ym=${ym}`)).json()).look;
  expect(look.holC).toBeUndefined();
  await board.admin.post('/api/meta', { ym, look: null });
  await board.admin.post('/api/theme', before);
});

test('📆 6 month outlook on small screens: nothing under the buttons, narrow days as marks, a tapped day in full; a phone, one month across; each month in its own style', async ({
  as,
  board
}) => {
  const { ym } = thisMonth();
  const tab = await as('family', { path: '/outlook', context: { viewport: { width: 744, height: 1133 } } });
  // the buttons have their own strip: the first month's name is below them
  const buttons = (await tab.locator('.outlook-actions').boundingBox())!;
  const head = (await tab.locator('.mini-head').first().boundingBox())!;
  expect(head.y).toBeGreaterThanOrEqual(buttons.y + buttons.height - 1);
  // tap a day: its events in full and + Add on that day
  const day10 = tab.locator('.outlook-grid .mini-cal').first().locator('.mini-day:not(.other)').nth(9);
  await day10.click();
  const sheet = tab.locator('#outlookDaySheet');
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: '+ Add on this day' }).click();
  await expect(tab.locator('#evDate')).toHaveValue(ym + '-10');
  await tab.locator('#evTitle').fill('Tiny tablet');
  await tab.locator('#evSave').click();
  // too narrow for names: a mark for it, the name in the day's sheet
  const ev = tab.locator('.mini-ev', { hasText: 'Tiny tablet' });
  await expect(ev.locator('.mini-mark')).toBeVisible();
  await expect(ev.locator('.mini-txt')).toBeHidden();
  await day10.click();
  await expect(sheet.getByRole('button', { name: /Tiny tablet/ })).toBeVisible();
  // closing: it shrinks back into the day, then it's gone
  await tab.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  // a month opened larger grows out of its place and goes back into it
  await tab.locator('.mini-head').nth(1).click();
  await expect(tab.locator('#outlookZoomSheet')).toBeVisible();
  await tab.keyboard.press('Escape');
  await expect(tab.locator('#outlookZoomSheet')).toHaveCount(0);
  // a phone: one month across, tall enough for the names
  const phone = await as('phone', { path: '/outlook' });
  await expect(phone.locator('.mini-ev', { hasText: 'Tiny tablet' }).locator('.mini-txt')).toBeVisible();
  const [a, b] = await Promise.all([0, 1].map(i => phone.locator('.mini-cal').nth(i).boundingBox()));
  expect(b!.y).toBeGreaterThan(a!.y + a!.height - 1);
  // a month with its own style in 🎨 Board style shows in it here too, as soon as it's picked
  const first = tab.locator('.outlook-grid .mini-cal').first();
  await expect(first).not.toHaveAttribute('style', /gradient/);
  await board.admin.post('/api/meta', { ym, look: { s: 'linen' } });
  await expect(first).toHaveAttribute('style', /gradient/);
  await expect(tab.locator('.outlook-grid .mini-cal').nth(1)).not.toHaveAttribute('style', /gradient/);
  await board.admin.post('/api/meta', { ym, look: null });
  expect(tab.errors.concat(phone.errors)).toEqual([]);
});

test('📷 Albums: every album with its cover; tap one to play it, tap again to stop', async ({ as }) => {
  const page = await as('tablet', { path: '/albums' });
  const tiles = page.locator('.albumTile');
  await expect(tiles).toHaveCount(2);
  await expect(tiles.nth(0)).toContainText('Photos');
  await expect(tiles.nth(1)).toContainText('Our trip');
  await expect(tiles.nth(1).locator('img')).toHaveAttribute('src', /\?album=trip$/);
  await tiles.nth(1).click();
  await expect(page.locator('#slides.on')).toBeVisible();
  await expect(page.locator('#slides img').first()).toHaveAttribute('src', /\?album=trip$/);
  await page.locator('#slides').click();
  await expect(page.locator('#slides.on')).toHaveCount(0);
  expect(page.errors).toEqual([]);
});

test('📆 6 month outlook: six months, add an event, 4 months kept on the board; the wall set from the console', async ({
  as,
  board
}) => {
  const { date } = thisMonth();
  const fam = await as('family', { path: '/outlook' });
  await expect(fam.locator('.mini-cal')).toHaveCount(6);
  await fam.getByRole('button', { name: '+ Add' }).click();
  await fam.locator('#evTitle').fill('Swim meet');
  await fam.locator('#evDate').fill(date);
  await fam.locator('#evSave').click();
  // (this month's: near its end, the next month shows those days too)
  const ev = fam.getByRole('region', { name: thisMonth().name }).locator('.mini-ev', { hasText: 'Swim meet' });
  await expect(ev).toBeVisible();
  await expect(ev).toHaveAttribute('translate', 'no'); // the family's own words are never translated
  // 4 months: kept on the board for this screen, so it's still 4 after a reload
  await fam.getByRole('button', { name: 'Outlook settings' }).click();
  await fam.getByRole('radio', { name: '4 months' }).click();
  await expect(fam.locator('.outlook-grid .mini-cal')).toHaveCount(4);
  await fam.reload();
  await expect(fam.locator('.outlook-grid .mini-cal')).toHaveCount(4);
  // the wall can't change its own: only earlier / later, and where the rest is set
  const wall = await as('wall', { path: '/outlook' });
  await expect(wall.locator('.mini-cal')).toHaveCount(6);
  await expect(wall.getByRole('button', { name: '+ Add' })).toHaveCount(0);
  await wall.getByRole('button', { name: 'Outlook settings' }).click();
  await expect(wall.getByText('set in the admin console')).toBeVisible();
  await expect(wall.getByRole('radio', { name: '4 months' })).toHaveCount(0);
  // the console sets the wall's, and the wall follows, live
  const devs = (await (await board.admin.api('/api/devices')).json()).devices as {
    id: string;
    role: string;
    name: string;
  }[];
  const { id, name } = devs.find(d => d.role === 'view')!;
  const admin = await as('admin', { path: '/admin' });
  const months = admin.getByLabel('Months in the outlook on ' + name);
  if (!(await months.isVisible())) await admin.getByText('📺 Screens', { exact: false }).first().click();
  await months.selectOption('4');
  await admin.getByLabel('Size of the outlook’s events on ' + name).selectOption('xl');
  await expect(wall.locator('.outlook-grid .mini-cal')).toHaveCount(4);
  await expect
    .poll(async () => (await (await board.admin.api('/api/devices/outlook')).json()).screens[id])
    .toEqual({ count: 4, size: 'xl' });
  await board.admin.post('/api/devices/outlook', { id, value: null });
  expect(fam.errors.concat(wall.errors, admin.errors)).toEqual([]);
});
