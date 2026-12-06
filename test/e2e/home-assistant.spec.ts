/*
===============================================================================
 Family Chalk Planner | Tests | e2e | home-assistant.spec.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     🏠 The Home Assistant page: the admin adds the address and the
     dashboards in ⚙️ Settings (nobody else sees the card); the page shows
     a dashboard with ?kiosk, tabs switch between them, the screen
     remembers its last, and one dashboard has no tabs. (A closed port
     stands in for Home Assistant: what's in the frame isn't the board's.)

 Used by:
     npm run e2e
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import { expect, test } from './fixtures.ts';

test.describe.configure({ mode: 'serial' });

const HA = 'http://127.0.0.1:9';
test.afterAll(async ({ board }) => {
  await board.admin.post('/api/hapage', { url: '', dashboards: [] });
});

test('the admin adds Home Assistant; the page shows its dashboards, with tabs', async ({ as, board }) => {
  const tablet = await as('tablet', { path: '/settings' });
  await expect(tablet.locator('#lunch')).toBeVisible();
  await expect(tablet.locator('#ha')).toHaveCount(0); // (an admin's: it changes what the pages may show)
  const fam = await as('family');
  await fam.locator('#menuBtn').click();
  await expect(fam.locator('#menuPanel')).toContainText('Meal plan');
  await expect(fam.locator('#menuPanel').getByRole('link', { name: /Home Assistant/ })).toHaveCount(0); // not yet

  const a = await as('admin', { path: '/settings' });
  const card = a.locator('#ha');
  await card.getByLabel('Home Assistant’s address').fill(HA + '/');
  await card.getByLabel('Dashboard', { exact: true }).fill('House');
  await card.getByLabel('Its path').fill('/lovelace/0');
  await card.getByRole('button', { name: '+ Add a dashboard' }).click();
  await card.getByLabel('Dashboard', { exact: true }).nth(1).fill('Cameras');
  await card.getByLabel('Its path').nth(1).fill('/dashboard-cameras');
  await card.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(card.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0);
  expect((await (await board.admin.api('/api/hapage')).json()).url).toBe(HA);

  await fam.reload();
  await fam.locator('#menuBtn').click();
  await fam
    .locator('#menuPanel')
    .getByRole('link', { name: /Home Assistant/ })
    .click();
  await expect(fam).toHaveURL(/\/home-assistant$/);
  await tablet.goto(board.url + '/home-assistant');
  const frame = tablet.locator('iframe.haframe');
  await expect(frame).toHaveAttribute('src', HA + '/lovelace/0?kiosk');
  await expect(tablet.getByRole('tab')).toHaveCount(2);
  await tablet.getByRole('tab', { name: 'Cameras' }).click();
  await expect(frame).toHaveAttribute('src', HA + '/dashboard-cameras?kiosk');
  await tablet.reload();
  await expect(tablet.locator('iframe.haframe')).toHaveAttribute('src', HA + '/dashboard-cameras?kiosk');
  expect(tablet.errors.filter(e => /Content Security Policy/i.test(e))).toEqual([]);
});

test('one dashboard: no tabs', async ({ as, board }) => {
  await board.admin.post('/api/hapage', { url: HA, dashboards: [{ name: 'House', path: '/lovelace/0' }] });
  const t = await as('tablet', { path: '/home-assistant' });
  await expect(t.locator('iframe.haframe')).toHaveAttribute('src', HA + '/lovelace/0?kiosk');
  await expect(t.getByRole('tab')).toHaveCount(0);
});
