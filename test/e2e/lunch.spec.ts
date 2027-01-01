/*
===============================================================================
 Family Chalk Planner | Tests | e2e/lunch.spec.ts
===============================================================================
 Version:   1.7.1
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2027-01-01

 Purpose:
     School lunch on the screens: a PDF menu added in ⚙️ Settings (from a
     stand-in Google Drive) shows on its days, in the day list and on 🍎
     School lunch; each screen shows its own menus (a screen's own pick, a
     kid's tablet its kid's, the wall's from the admin console); and in a
     month's last days, a screen that edits is reminded to add next
     month's.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude

 1.7.1     2027-01-01   joshua    The day read is never today, which the other
                        claude    tests fill with events.
===============================================================================
*/

import { expect, test, thisMonth } from './fixtures.ts';
import { menuPicture, pdfAround } from '../lunch-menus.ts';

test.describe.configure({ mode: 'serial' }); // (one menu, added in the first test, read by the others)

const FILE = 'e2elunchmenu_aaaaaaaaaaaa';
const KIDS = [
  { id: 'lunchava', name: 'Ava', kid: true },
  { id: 'lunchben', name: 'Ben', kid: true }
];
let before: unknown[] = [];
const { ym } = thisMonth();

test.beforeAll(async ({ board }) => {
  before = (await (await board.admin.api('/api/chores')).json()).people;
  await board.admin.post('/api/chores/people', { people: [...before, ...KIDS] });
  board.drive.set(FILE, pdfAround(await menuPicture(ym)));
});
test.afterAll(async ({ board }) => {
  await board.admin.post('/api/lunch', { menus: [], show: null });
  await board.admin.post('/api/chores/people', { people: before });
});

test('a PDF menu added in Settings: on its days, in the day list and on 🍎 School lunch', async ({ as, board }) => {
  test.setTimeout(120_000);
  const t = await as('tablet', { path: '/settings' });
  const card = t.locator('#lunch');
  await card.getByRole('button', { name: '+ Add a menu' }).click();
  await card.getByLabel('School', { exact: true }).fill('Lincoln');
  await card.getByLabel('This month’s PDF (a Google Drive link)').fill(`https://drive.google.com/file/d/${FILE}/view`);
  await card.getByRole('button', { name: 'Ava', exact: true }).click();
  await card.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(card.locator('.lunchstate').first()).toContainText('✓', { timeout: 90_000 });

  await t.goto(board.url + '/edit');
  // (not today, which the other tests fill with events: the menu has the 1st and the 8th)
  const day = t.locator(`.day[data-date="${ym}-${thisMonth().day === 1 ? '08' : '01'}"]`);
  await expect(day).toContainText('🍽️ Walking Taco · Cheese Quesadilla');
  await day.click();
  await expect(t.locator('#dayView .lunchbox')).toContainText('Apple Slices');

  await t.goto(board.url + '/lunch');
  const img = t.locator('.lunchmenu img');
  await expect(img).toBeVisible();
  expect(await img.evaluate(i => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(100);
  expect(t.errors).toEqual([]);
});

test('each screen shows its own menus: its pick, a kid’s tablet its kid’s, the wall’s from the console', async ({
  as,
  board
}) => {
  test.setTimeout(90_000);
  const lunch = await (await board.admin.api('/api/lunch')).json();
  const menus = [
    ...lunch.menus,
    {
      name: 'Ridge',
      color: '#A9D8A0',
      people: ['lunchben'],
      kind: 'nutrislice',
      link: 'https://district.nutrislice.com/menu/lincoln/lunch'
    }
  ];
  const saved = await (await board.admin.post('/api/lunch', { menus })).json();
  const [lincoln, ridge] = saved.menus.map((m: { id: string }) => m.id);
  const slate = (p: Awaited<ReturnType<typeof as>>) => p.locator('.slate');

  // both, each saying whose
  const f = await as('family');
  await expect(slate(f)).toContainText('Lincoln: Walking Taco', { timeout: 20_000 });
  await expect(slate(f)).toContainText('Ridge: Pizza');
  // unticked on this screen: none
  const pick = (value: string[] | null) =>
    f.evaluate(async v => {
      await fetch('api/lunchshow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Chalk': '1' },
        body: JSON.stringify({ value: v })
      });
    }, value);
  await pick([]);
  await f.reload();
  await expect(slate(f)).toBeVisible();
  await expect(slate(f)).not.toContainText('🍽️');
  await pick(null);

  // a kid's tablet (its chores, no calendar): on 🍎 School lunch, only that kid's school
  const menusOn = async (kid: string) => {
    const p = await as('kid:' + kid, { path: '/lunch' });
    await expect(p.locator('.lunchmenu').first()).toBeVisible();
    return p.locator('.lunchmenu h3').allTextContents();
  };
  expect(await menusOn('lunchava')).toEqual(['Lincoln']);
  expect(await menusOn('lunchben')).toEqual(['Ridge']);

  // the wall: its menus picked in the console
  await as('wall');
  const devs = (await (await board.admin.api('/api/devices')).json()).devices as {
    id: string;
    role: string;
    name: string;
  }[];
  const wall = devs.find(d => d.role === 'view')!;
  const page = await as('admin', { path: '/admin' });
  const box = page.getByRole('checkbox', { name: 'Lincoln lunch on ' + wall.name });
  if (!(await box.isVisible())) await page.getByText('📺 Screens', { exact: false }).first().click();
  await box.uncheck();
  await expect
    .poll(async () => (await (await board.admin.api('/api/devices/lunchshow')).json()).screens[wall.id])
    .toEqual([ridge]);
  const w = await as('wall');
  await expect(slate(w)).toContainText('Pizza');
  await expect(slate(w)).not.toContainText('Walking Taco');
  await board.admin.post('/api/devices/lunchshow', { id: wall.id, value: null });
  expect(lincoln).toBeTruthy();
  await board.admin.post('/api/lunch', { menus: lunch.menus });
});

test('in a month’s last days, a signed-in screen is reminded to add next month’s menu', async ({ as }) => {
  const [y, m] = ym.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const time = new Date(y, m - 1, last - 1, 10);
  const next = new Date(y, m, 15).toLocaleString('en-US', { month: 'long' });
  const t = await as('tablet', { time });
  await expect(t.locator('.notes .lunchnote')).toHaveText(`🍽️ Add ${next}’s lunch menu`);
  // a family screen and the wall can't add one: no reminder
  for (const kind of ['family', 'wall']) {
    const p = await as(kind, { time });
    await expect(p.locator('.notes')).toBeVisible();
    await expect(p.locator('.lunchnote')).toHaveCount(0);
  }
  // too early in the month: nothing
  const early = await as('tablet', { time: new Date(y, m - 1, 10, 10) });
  await expect(early.locator('.notes')).toBeVisible();
  await expect(early.locator('.lunchnote')).toHaveCount(0);
});
