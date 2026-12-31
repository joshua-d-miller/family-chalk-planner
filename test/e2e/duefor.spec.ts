/*
===============================================================================
 Family Chalk Planner | Tests | Browser | duefor.spec.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🦷 Due for, on the Reminders page: a check-up added there is due while
     nothing on the calendar matches it; once one is booked, it says when.
     The wall's Notes column says what's due.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import { test, expect, thisMonth } from './fixtures.ts';

test('a check-up that comes round: due, then booked', async ({ as, board }) => {
  const fam = await as('family', { path: '/reminders' });
  const due = fam.locator('#dueFor');
  await due.getByRole('button', { name: '+ Check-up' }).click();
  await fam.getByLabel('What').fill('Eye exam');
  await fam.getByLabel('Found on the calendar by').fill('eye exam, optometrist');
  await fam.getByLabel('Every').fill('12');
  await fam.getByRole('button', { name: 'Save' }).click();
  await expect(due.locator('.lrow', { hasText: 'Eye exam' })).toContainText('is due');

  // the wall's Notes column says so
  await board.admin.post('/api/right-pages', { view: 'month', pages: ['info', 'reminders'] });
  const wall = await as('wall');
  await expect(wall.locator('.nslot-reminders')).toContainText(/Eye exam\s*is due/);
  await board.admin.post('/api/right-pages', { view: 'month', pages: ['info', 'meals', 'jars'] });

  // booked: no longer due
  const { date } = thisMonth();
  const ev = await (await board.admin.post('/api/events', { title: 'Optometrist', date, allDay: true })).json();
  await fam.reload();
  await expect(due.locator('.lrow', { hasText: 'Eye exam' })).not.toContainText('is due');
  await board.admin.post('/api/events/delete', { ref: { href: ev.href }, origDate: date });
  await due.getByRole('button', { name: 'Change Eye exam' }).click();
  await fam.getByRole('button', { name: 'Remove' }).click();
  await expect(due.locator('.lrow', { hasText: 'Eye exam' })).toHaveCount(0);
  expect(fam.errors.concat(wall.errors)).toEqual([]);
});
