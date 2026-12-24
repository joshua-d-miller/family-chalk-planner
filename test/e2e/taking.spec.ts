/*
===============================================================================
 Family Chalk Planner | Tests | Browser | taking.spec.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🙋 Who's taking what: given out from the event's card on a tablet, the
     face on the event (it keeps its own color), and given back to nobody
     with a swipe in a phone's list. The wall shows the face but can't
     give events out.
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

test('given out on a tablet, its face on it, back to nobody with a swipe on a phone', async ({ as, board }) => {
  const { date } = thisMonth();
  const chores = await (await board.admin.api('/api/chores')).json();
  const others = chores.people.filter((p: { id: string }) => !['tkmira', 'tktheo'].includes(p.id));
  await board.admin.post('/api/chores/save', {
    people: [...others, { id: 'tkmira', name: 'Mira', color: '#b49ce0' }, { id: 'tktheo', name: 'Theo' }],
    chores: chores.chores
  });
  await board.admin.post('/api/events', { title: 'Swim class', date, allDay: false, time: '16:30', minutes: 60 });

  // a tablet: the day, the event's card, Who's taking it?
  const tab = await as('tablet', { path: '/edit' });
  const cell = await tab.locator(`#grid [data-date="${date}"]`).boundingBox();
  await tab.mouse.click(cell!.x + cell!.width / 2, cell!.y + cell!.height - 6);
  await tab
    .locator('#dayView')
    .getByRole('button', { name: /Swim class/ })
    .click();
  await tab.locator('#evTake').click();
  await tab.locator('#takeSheet').getByRole('button', { name: /Mira/ }).click();
  await expect(tab.locator('#takeSheet')).toHaveCount(0);
  await expect(tab.locator('#evSheet').getByRole('img', { name: 'Mira is taking it' })).toBeVisible();
  await tab.locator('#evSheet').getByRole('button', { name: 'Cancel' }).click();

  // the wall: the face, no way to give it out
  const wall = await as('wall', { path: '/' });
  await wall.mouse.click(cell!.x + cell!.width / 2, cell!.y + cell!.height - 6);
  const row = wall.locator('#dayView').getByRole('button', { name: /Swim class/ });
  await expect(row.getByRole('img', { name: 'Mira is taking it' })).toBeVisible();

  // a phone's list: a swipe to the left, then Nobody
  const phone = await as('phone', { path: '/edit' });
  const li = phone.locator('#agenda li', { hasText: 'Swim class' });
  await expect(li.getByRole('img', { name: 'Mira is taking it' })).toBeVisible();
  const b = (await li.boundingBox())!;
  await phone.mouse.move(b.x + b.width - 10, b.y + b.height / 2);
  await phone.mouse.down();
  await phone.mouse.move(b.x + 20, b.y + b.height / 2, { steps: 5 });
  await phone.mouse.up();
  await phone.locator('#takeSheet').getByRole('button', { name: 'Nobody' }).click();
  await expect(li.getByRole('img', { name: /is taking it/ })).toHaveCount(0);
  await expect(phone.locator('#evSheet')).toHaveCount(0); // a swipe isn't a tap
  expect(tab.errors.concat(wall.errors, phone.errors)).toEqual([]);
});
