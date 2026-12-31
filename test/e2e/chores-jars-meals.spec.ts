/*
===============================================================================
 Family Chalk Planner | Tests | Browser | chores-jars-meals.spec.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Updated:   2026-12-23

 Purpose:
     Chores (tablet, phone, kid's tablet, wall), reward jars and the meal
     plan.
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

 0.14.0    2026-11-07   joshua    Back to the calendar from the tab bar.
                        claude

 1.2.0    2026-11-21   joshua    The big jar from the Notes column: ★ Reward
                        claude    empties only that jar.

 1.3.0    2026-11-26   joshua    Swiping through the pinned pages and back.
                        claude    A page swiped to goes back after 2 quiet
                                  minutes, or stays when the screen says
                                  Never.

 1.4.0     2026-11-28   joshua    A morning routine on a kid's tablet fills
                        claude    their jar; a chore into the bedtime routine;
                                  🌟 My day.

 1.6.0    2026-12-15   joshua    📋 Chart: today's box ticks.
                        claude

 1.7.0     2026-12-23   joshua    A practice timer; the reading log.
                        claude
===============================================================================
*/

import { test, expect } from './fixtures.ts';
import type { Page } from '@playwright/test';

const names = { dad: 'Josh', mom: 'Tarin', kid1: 'Theo', kid2: 'Nora' };
async function exampleChores(board) {
  const v = await (await board.admin.post('/api/chores/save', { example: true })).json();
  await board.admin.post('/api/chores/save', {
    people: v.people.map(p => ({ ...p, name: names[p.id] })),
    chores: v.chores
  });
}
const doneOf = async (board, title) => {
  const c = (await (await board.admin.api('/api/chores')).json()).chores.find(x => x.title === title);
  return c.each ? c.doneEach : c.done;
};

// this screen's (or person's) pinned pages: read, and set (they also hold its ★ pictures)
const pinsOf = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    fetch('api/favorites')
      .then(r => r.json())
      .then(d => d.items || [])
  );
const setPins = (page: Page, items: string[]) =>
  page.evaluate(
    v =>
      fetch('api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
        body: JSON.stringify({ items: v })
      }).then(r => r.status),
    items
  );

test('chores from the tablet: swipe across the board, tick one off, back to the calendar', async ({ as, board }) => {
  await exampleChores(board);
  const page = await as('tablet');
  const before = await pinsOf(page);
  await setPins(page, []); // nothing pinned: a swipe goes to Chores
  await page.reload();
  const b = (await page.locator('.slate').boundingBox())!;
  await page.mouse.move(b.x + 800, b.y + 300);
  await page.mouse.down();
  await page.mouse.move(b.x + 600, b.y + 305, { steps: 6 });
  await page.mouse.move(b.x + 400, b.y + 310, { steps: 6 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/chores$/);
  await expect(page.locator('#chCols .chcol h3', { hasText: 'Josh & Tarin' })).toBeVisible();
  await page.locator('.chitem', { hasText: 'Wipe kitchen counters' }).click();
  await expect(page.locator('.chitem', { hasText: 'Wipe kitchen counters' })).toHaveClass(/done/);
  await expect.poll(() => doneOf(board, 'Wipe kitchen counters')).toBe(1);
  await page.locator('#chTabs button', { hasText: 'This week' }).click();
  await expect(page.locator('.chitem', { hasText: 'Fold laundry' })).toContainText('0 of 3');
  await page.locator('#tabbar a', { hasText: 'Calendar' }).click(); // a tablet: the tab bar
  await expect(page).toHaveURL(/\/edit$/);
  await setPins(page, before);
});

test('📋 Chart: the week\u2019s daily chores, each person down the side; today\u2019s box ticks', async ({
  as,
  board
}) => {
  await exampleChores(board);
  const page = await as('tablet');
  await page.goto(page.url().replace(/edit$/, 'chores'));
  await page.locator('#chChartBtn').click();
  const chart = page.locator('#choreChart');
  await expect(chart).toBeVisible();
  await expect(page.locator('#chCols')).toBeHidden();
  await expect(chart.locator('.chwho', { hasText: 'Theo' })).toBeVisible();
  const row = chart.locator('tr', { hasText: 'Quick living room pickup' }).first();
  const cell = row.locator('td.today .chcell');
  const was = await doneOf(board, 'Quick living room pickup');
  if (was) await cell.click(); // (from an earlier test: start from not done)
  await expect(cell).not.toHaveClass(/done/);
  await cell.click();
  await expect(cell).toHaveClass(/done/);
  await expect.poll(() => doneOf(board, 'Quick living room pickup')).toBe(1);
  await page.screenshot({ path: test.info().outputPath('chart.png') });
  await cell.click(); // undone again
  await expect(cell).not.toHaveClass(/done/);
});

test('swiping goes through the pinned pages and back, and stops at the last one', async ({ as }) => {
  const page = await as('tablet');
  const before = await pinsOf(page);
  const swipe = async (left: boolean) => {
    const at = { x: 590, y: 420 };
    await page.mouse.move(at.x + (left ? 200 : -200), at.y);
    await page.mouse.down();
    await page.mouse.move(at.x, at.y + 4, { steps: 6 });
    await page.mouse.move(at.x + (left ? -200 : 200), at.y + 8, { steps: 6 });
    await page.mouse.up();
  };
  try {
    expect(await setPins(page, ['meals', 'pantry'])).toBe(200);
    await page.reload();
    await page.waitForTimeout(800);
    await swipe(true);
    await expect(page).toHaveURL(/\/meals$/);
    // the dots: the calendar, meals, pantry, with meals lit
    await expect(page.locator('.swipeDots i')).toHaveCount(3);
    await expect(page.locator('.swipeDots i').nth(1)).toHaveClass(/on/);
    await swipe(true);
    await expect(page).toHaveURL(/\/pantry$/);
    await swipe(true); // the last one: it doesn't go round
    await page.waitForTimeout(400);
    await expect(page).toHaveURL(/\/pantry$/);
    await swipe(false);
    await expect(page).toHaveURL(/\/meals$/);
    await swipe(false);
    await expect(page).toHaveURL(/\/edit$/);
    await expect(page.locator('.swipeDots i').first()).toHaveClass(/on/); // back on the calendar
    await swipe(false); // the calendar: a swipe to the right goes nowhere
    await page.waitForTimeout(400);
    await expect(page).toHaveURL(/\/edit$/);
  } finally {
    await setPins(page, before); // (the tablet is shared by the other tests)
  }
});

test('a pinned 🗓️ Week isn’t in the swipe: it’s the calendar itself', async ({ as }) => {
  const page = await as('tablet');
  const before = await pinsOf(page);
  try {
    await setPins(page, ['week', 'meals']);
    await page.reload();
    await page.waitForTimeout(800);
    await page.mouse.move(790, 420);
    await page.mouse.down();
    await page.mouse.move(590, 424, { steps: 6 });
    await page.mouse.move(390, 428, { steps: 6 });
    await page.mouse.up();
    await expect(page).toHaveURL(/\/meals$/);
  } finally {
    await setPins(page, before);
  }
});

test('a page swiped to goes back to the calendar after 2 quiet minutes', async ({ as }) => {
  const page = await as('tablet');
  const before = await pinsOf(page);
  try {
    await setPins(page, []); // nothing pinned: a swipe goes to Chores
    await page.clock.install();
    await page.reload();
    const b = (await page.locator('.slate').boundingBox())!;
    await page.mouse.move(b.x + 800, b.y + 300);
    await page.mouse.down();
    await page.mouse.move(b.x + 600, b.y + 305, { steps: 6 });
    await page.mouse.move(b.x + 400, b.y + 310, { steps: 6 });
    await page.mouse.up();
    await expect(page).toHaveURL(/\/chores$/);
    await page.clock.fastForward('01:30');
    await page.mouse.click(600, 120); // a tap: the 2 minutes start again
    await page.clock.fastForward('01:30');
    await expect(page).toHaveURL(/\/chores$/);
    await page.clock.fastForward('00:40');
    await expect(page).toHaveURL(/\/edit$/);
  } finally {
    await setPins(page, before);
  }
});

test('a page swiped to stays when this screen says Never (⚙️ Settings → This screen)', async ({ as }) => {
  const page = await as('tablet');
  const before = await pinsOf(page);
  const backAfter = (v: number | null) =>
    page.evaluate(
      v =>
        fetch('api/backafter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
          body: JSON.stringify({ value: v })
        }).then(r => r.status),
      v
    );
  try {
    await setPins(page, []);
    expect(await backAfter(7)).toBe(400); // only the choices on offer
    expect(await backAfter(0)).toBe(200);
    await page.clock.install();
    await page.reload();
    const b = (await page.locator('.slate').boundingBox())!;
    await page.mouse.move(b.x + 800, b.y + 300);
    await page.mouse.down();
    await page.mouse.move(b.x + 600, b.y + 305, { steps: 6 });
    await page.mouse.move(b.x + 400, b.y + 310, { steps: 6 });
    await page.mouse.up();
    await expect(page).toHaveURL(/\/chores$/);
    await page.clock.fastForward('10:00');
    await expect(page).toHaveURL(/\/chores$/);
  } finally {
    await backAfter(null);
    await setPins(page, before);
  }
});

test('change the chores: add one for the kids, each their own', async ({ as, board }) => {
  await exampleChores(board);
  const page = await as('tablet', { path: '/chores' });
  await page.locator('#chEdit').click();
  await expect(page.locator('#chedmodal')).toBeVisible();
  await page.getByRole('radio', { name: 'Every week' }).click();
  await page.locator('#chedAddC').click();
  await page.keyboard.type('Water the plants');
  const row = page.locator('#chedList .chedc').last();
  await row.locator('.who .seg', { hasText: 'Theo' }).click();
  await row.locator('.who .seg', { hasText: 'Nora' }).click();
  await row.locator('.who .seg', { hasText: 'Each does their own' }).click();
  await page.locator('#chedSave').click();
  await expect(page.locator('#chedmodal')).toHaveCount(0);
  const c = (await (await board.admin.api('/api/chores')).json()).chores.find(x => x.title === 'Water the plants');
  expect(c).toMatchObject({ every: 'week', who: ['kid1', 'kid2'], each: true });
});

test('a phone: /chores asks to sign in, then shows the chores on one page', async ({ as, board }) => {
  await exampleChores(board);
  const out = await as('phone-signed-out');
  await expect(out.locator('#signpad')).toBeVisible();
  await expect(out.locator('#pairpad')).toHaveCount(0);
  const phone = await as('phone');
  await expect(phone.locator('body')).toHaveClass(/chorespage/);
  await expect(phone.locator('#chores h2')).toHaveText('Chores');
  await phone.locator('.chitem', { hasText: 'Quick living room pickup' }).click();
  await expect.poll(() => doneOf(board, 'Quick living room pickup')).toBe(1);
  await phone.locator('.chitem', { hasText: 'Quick living room pickup' }).click(); // and back, for the other tests
  await expect.poll(() => doneOf(board, 'Quick living room pickup')).toBe(0);
  // nothing runs off the side of the phone
  expect(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("a kid's tablet shows only their chores, and they can only tick their own", async ({ as, board }) => {
  await exampleChores(board);
  const kid = await as('kid:kid1');
  await expect(kid).toHaveURL(/\/chores$/); // a kid's tablet opens on their chores
  await expect(kid.locator('#chores h2')).toHaveText('Theo’s chores');
  await expect(kid.locator('#chCols .chcol h3').first()).toContainText('Just me');
  await kid.locator('.chitem', { hasText: 'Put dirty clothes in hampers' }).click();
  await expect.poll(async () => (await doneOf(board, 'Put dirty clothes in hampers')).kid1).toBe(1);
  expect((await doneOf(board, 'Put dirty clothes in hampers')).kid2).toBe(0);
  // someone else's chore, straight to the server: refused
  const dad = (await (await board.admin.api('/api/chores')).json()).chores.find(
    c => c.who.length === 1 && c.who[0] === 'dad'
  );
  expect(
    await kid.evaluate(
      id =>
        fetch('/api/chores/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
          body: JSON.stringify({ id })
        }).then(r => r.status),
      dad.id
    )
  ).toBe(403);
});

test("a kid's tablet: a morning routine in order, with pictures; finishing it fills their jar", async ({
  as,
  board
}) => {
  await exampleChores(board);
  const pic = (await (await board.admin.api('/api/clip/search?q=tooth')).json()).found[0].id;
  const add = (chore: Record<string, unknown>) => board.admin.post('/api/chores/item', { chore });
  // listed out of order: the steps go by their times
  await add({ id: 'rdress', title: 'Get dressed', who: ['kid1'], every: 'day', routine: 'morning', at: '07:10' });
  await add({
    id: 'rteeth',
    title: 'Brush teeth',
    who: ['kid1'],
    every: 'day',
    routine: 'morning',
    at: '07:00',
    icon: pic
  });
  await board.admin.post('/api/jars', {
    jars: [{ id: 'theo', name: 'Theo', pieces: ['star'], count: 0, goal: 10, who: 'kid1' }]
  });
  try {
    const kid = await as('kid:kid1');
    const steps = kid.locator('#routines .routine[data-routine="morning"] .step');
    await expect(steps).toHaveCount(2);
    await expect(steps.nth(0)).toContainText('Brush teeth');
    await expect(steps.nth(0)).toHaveClass(/next/);
    await expect(steps.nth(0).locator('img.pic')).toBeVisible();
    await expect(kid.locator('#chCols')).not.toContainText('Brush teeth'); // only in its routine
    await steps.nth(0).click();
    await expect(steps.nth(1)).toHaveClass(/next/);
    await steps.nth(1).click();
    await expect(kid.locator('.routine[data-routine="morning"] h3')).toContainText('all done ✓');
    await expect
      .poll(async () => (await (await board.admin.api('/api/jars')).json())[0].count, { message: 'a piece went in' })
      .toBe(1);
    expect(kid.errors).toEqual([]);
  } finally {
    for (const id of ['rdress', 'rteeth']) await board.admin.post('/api/chores/item/delete', { id });
    await board.admin.post('/api/jars', { jars: [] });
  }
});

test('change the chores: a daily chore into the bedtime routine, at a time', async ({ as, board }) => {
  await exampleChores(board);
  const page = await as('tablet', { path: '/chores' });
  await page.locator('#chEdit').click();
  const row = page.locator('#chedList .chedc', { has: page.locator('input[value="Put away toys and belongings"]') });
  await row.getByRole('radio', { name: 'Bedtime' }).click();
  await row.locator('input[type="time"]').fill('19:30');
  await page.locator('#chedSave').click();
  await expect(page.locator('#chedmodal')).toHaveCount(0);
  const c = (await (await board.admin.api('/api/chores')).json()).chores.find(
    x => x.title === 'Put away toys and belongings'
  );
  expect(c).toMatchObject({ routine: 'bedtime', at: '19:30' });
  await expect(page.locator('#routines .routine[data-routine="bedtime"]').first()).toContainText('Put away toys');
});

test("🌟 My day: a kid's own events today, big, and their routine; another kid's aren't there", async ({
  as,
  board
}) => {
  await exampleChores(board);
  const date = (await (await board.admin.api('/api/today')).json()).today;
  const hrefs: string[] = [];
  for (const title of ['Theo’s soccer', 'Nora piano', 'Family movie night', 'Theodore visits'])
    hrefs.push((await (await board.admin.post('/api/events', { title, date, allDay: true })).json()).href);
  await board.admin.post('/api/chores/item', {
    chore: { id: 'mdteeth', title: 'Brush teeth', who: ['kid1'], every: 'day', routine: 'bedtime' }
  });
  try {
    const kid = await as('kid:kid1', { path: '/myday' });
    await expect(kid.locator('#myday h2')).toHaveText('Theo’s day');
    const today = kid.locator('#mdToday');
    await expect(today).toContainText('Theo’s soccer');
    await expect(today).toContainText('Family movie night');
    await expect(today).not.toContainText('Nora piano');
    await expect(today).not.toContainText('Theodore', { timeout: 100 }); // a name, not part of a longer one
    await expect(kid.locator('#mdKids')).toHaveCount(0); // a kid's tablet is always theirs
    await kid.locator('#routines .step', { hasText: 'Brush teeth' }).click();
    await expect.poll(async () => (await doneOf(board, 'Brush teeth')) as number).toBe(1);
    // a tablet: tap a kid's name
    const tab = await as('tablet', { path: '/myday' });
    await tab.locator('#mdKids button', { hasText: 'Nora' }).click();
    await expect(tab.locator('#myday h2')).toHaveText('Nora’s day');
    await expect(tab.locator('#mdToday')).toContainText('Nora piano');
    await expect(tab.locator('#mdToday')).not.toContainText('soccer');
    expect(kid.errors.concat(tab.errors)).toEqual([]);
  } finally {
    for (const href of hrefs) await board.admin.post('/api/events/delete', { ref: { href }, origDate: date });
    await board.admin.post('/api/chores/item/delete', { id: 'mdteeth' });
  }
});

test('the wall shows chores when swiped to, but can’t tick them', async ({ as, board }) => {
  await exampleChores(board);
  const wall = await as('wall');
  const b = (await wall.locator('.slate').boundingBox())!;
  await wall.mouse.move(b.x + 800, b.y + 300);
  await wall.mouse.down();
  await wall.mouse.move(b.x + 600, b.y + 305, { steps: 6 });
  await wall.mouse.move(b.x + 400, b.y + 310, { steps: 6 });
  await wall.mouse.up();
  await expect(wall).toHaveURL(/\/chores$/);
  await expect(wall.locator('.chitem').first()).toBeVisible();
  await expect(wall.locator('.chitem.can')).toHaveCount(0);
  await expect(wall.locator('#chBack')).toBeVisible();
});

test('reward jars: add a jar, add pieces, take one out', async ({ as, board }) => {
  await board.admin.post('/api/jars', { jars: [] });
  const page = await as('tablet', { path: '/jars' });
  await page.locator('.jaradd').click();
  await page.locator('#jName').fill('Nora');
  await page.locator('#jSave').click();
  await expect(page.locator('#jarSheet')).toHaveCount(0);
  await page.getByRole('button', { name: /Add a star/ }).click();
  await page.getByRole('button', { name: /Add a star/ }).click();
  await expect.poll(async () => (await (await board.admin.api('/api/jars')).json())[0]?.count).toBe(2);
  await page.getByRole('button', { name: 'Take one out' }).click();
  await expect
    .poll(async () => (await (await board.admin.api('/api/jars')).json())[0])
    .toMatchObject({ name: 'Nora', count: 1 });
  await board.admin.post('/api/jars', { jars: [] });
});

test('the big jar: tap a jar in Notes, fill it, ★ Reward empties only that one', async ({ as, board }) => {
  await board.admin.post('/api/jars', {
    jars: [
      { id: 'nora', name: 'Nora', pieces: ['star'], count: 2, goal: 3 },
      { id: 'leo', name: 'Leo', pieces: ['heart'], count: 4, goal: 10 }
    ]
  });
  const page = await as('family');
  const jar = page.locator('.notes .jar[data-id="nora"]');
  await expect(jar).toBeVisible();
  await jar.click();
  const big = page.locator('#jarZoom');
  await expect(big.locator('#jzTitle')).toHaveText('Nora’s Jar');
  await expect(page).toHaveURL(/\/edit$/); // it opened the jar, not the Jars page
  await big.getByRole('button', { name: 'Add a heart' }).click();
  await expect(big.locator('#jzCount')).toContainText('Full! 3 / 3');
  await big.getByRole('button', { name: '★ Reward!' }).click(); // ("Are you sure?" -> yes)
  await expect
    .poll(async () =>
      ((await (await board.admin.api('/api/jars')).json()) as { id: string; count: number }[]).map(j => [j.id, j.count])
    )
    .toEqual([
      ['nora', 0],
      ['leo', 4]
    ]);
  await page.mouse.click(10, 10); // outside the jar: it goes back
  await expect(page.locator('#jarZoom.open')).toHaveCount(0);
  expect(page.errors).toEqual([]);
  await board.admin.post('/api/jars', { jars: [] });
});

test('meal plan: from the board, add meals, they show in the Notes column', async ({ as, board }) => {
  await board.admin.post('/api/meals', { items: [] });
  const page = await as('tablet');
  await page.locator('.nslot-meals').click();
  await expect(page).toHaveURL(/\/meals$/);
  const wall = await as('wall');
  await board.admin.post('/api/meals', { items: [{ t: 'Tacos' }, { t: 'Spaghetti' }] });
  await expect(wall.locator('.nslot-meals')).toContainText('Tacos', { timeout: 15_000 });
  await expect(wall.locator('.nslot-meals')).toContainText('Spaghetti');
});

test('⏲️ a practice timer: a kid’s name on it, and a piece in their jar when it runs out', async ({ as, board }) => {
  await board.admin.post('/api/jars', {
    jars: [{ id: 'theo', name: 'Theo', pieces: ['star'], count: 0, goal: 10, who: 'kid1' }]
  });
  try {
    const page = await as('tablet', { path: '/timers' });
    await page.getByRole('button', { name: '+ Timer' }).click();
    await page.getByLabel('What for').fill('Piano');
    await page.getByRole('radio', { name: '🫙 Theo' }).click();
    await page.getByRole('button', { name: 'Start' }).click();
    const t = page.locator('section.timer', { hasText: 'Piano' });
    await expect(t).toContainText('🫙 Theo');
    // (it runs out: the server is told it ends now, rather than waiting 10 minutes)
    const timer = (await (await board.admin.api('/api/timers')).json()).items.find(x => x.name === 'Piano');
    expect(timer.kid).toBe('kid1');
    await board.admin.post('/api/timers/item', { timer: { ...timer, endsAt: Date.now() - 1 } });
    await expect(t).toContainText('Done!');
    await expect
      .poll(async () => (await (await board.admin.api('/api/jars')).json())[0].count, { message: 'a piece went in' })
      .toBe(1);
    await board.admin.post('/api/timers/item/delete', { id: timer.id });
    expect(page.errors).toEqual([]);
  } finally {
    await board.admin.post('/api/jars', { jars: [] });
  }
});

test('📚 the reading log: a kid’s tablet puts a book on its own shelf; 🌟 My day shows it', async ({ as, board }) => {
  await exampleChores(board);
  const kid = await as('kid:kid1', { path: '/reading' });
  const shelf = kid.getByRole('list', { name: 'Theo’s shelf' });
  await kid.getByLabel('A book read').fill('Dog Man');
  await kid.getByRole('button', { name: '+ Book' }).click();
  await expect(shelf.getByRole('listitem')).toHaveText(['Dog Man✕']);
  await kid.goto(kid.url().replace(/reading$/, 'myday'));
  await expect(kid.getByRole('list', { name: 'Theo’s shelf' })).toContainText('Dog Man');
  // the family's page has a tab for each kid
  const fam = await as('family', { path: '/reading' });
  await expect(fam.getByRole('list', { name: 'Theo’s shelf' })).toContainText('Dog Man');
  await fam.getByRole('button', { name: 'Take Dog Man off' }).click();
  await expect(fam.getByRole('list', { name: 'Theo’s shelf' }).getByRole('listitem')).toHaveCount(0);
  expect(kid.errors.concat(fam.errors)).toEqual([]);
});
