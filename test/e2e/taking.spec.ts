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
     face on the event, on the wall's month too, and given back to nobody
     with a swipe in a phone's list.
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

// the family list as it was (it holds 8 at most, and the next test file adds its own)
let family: { people: unknown[]; chores: unknown[] } | null = null;
// and its events (today's square is every test's)
const added: { href: string; date: string }[] = [];
test.afterEach(async ({ board }) => {
  if (family) await board.admin.post('/api/chores/save', { people: family.people, chores: family.chores });
  family = null;
  for (const e of added) await board.admin.post('/api/events/delete', { ref: { href: e.href }, origDate: e.date });
  added.length = 0;
});

test('given out on a tablet, its face on it, back to nobody with a swipe on a phone', async ({ as, board }) => {
  // the first day from today with nothing on it (today's square is full of other tests' events)
  const { date: today, ym } = thisMonth();
  const month = (await (await board.admin.api('/api/month?ym=' + ym)).json()) as {
    events: { start: string; end: string }[];
  };
  const next = (d: string) => new Date(Date.parse(d + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);
  let date = today;
  for (let d = today; d.startsWith(ym); d = next(d))
    if (!month.events.some(e => e.start <= d && e.end >= d)) {
      date = d;
      break;
    }
  const chores = await (await board.admin.api('/api/chores')).json();
  const others = chores.people.filter((p: { id: string }) => !['tkmira', 'tktheo'].includes(p.id));
  family = chores;
  const saved = await board.admin.post('/api/chores/save', {
    people: [...others, { id: 'tkmira', name: 'Mira', color: '#b49ce0' }, { id: 'tktheo', name: 'Theo' }],
    chores: chores.chores
  });
  expect(saved.status).toBe(200);
  added.push({
    href: (
      await (
        await board.admin.post('/api/events', { title: 'Swim class', date, allDay: false, time: '16:30', minutes: 60 })
      ).json()
    ).href,
    date
  });

  // a tablet: the day, the event's card, Who's taking it?
  const tab = await as('tablet', { path: '/edit' });
  const cell = await tab.locator(`#grid [data-date="${date}"]`).boundingBox();
  await tab.mouse.click(cell!.x + cell!.width - 6, cell!.y + 6);
  await tab
    .locator('#dayView')
    .getByRole('button', { name: /Swim class/ })
    .click();
  await tab.locator('#evTake').click();
  await tab.locator('#takeSheet').getByRole('button', { name: /Mira/ }).click();
  await expect(tab.locator('#takeSheet')).toHaveCount(0);
  await expect(tab.locator('#evSheet').getByRole('img', { name: 'Mira is taking it' })).toBeVisible();
  await tab.locator('#evSheet').getByRole('button', { name: 'Cancel' }).click();

  // the wall: the face on the month
  const wall = await as('wall', { path: '/' });
  await expect(
    wall.locator(`#grid [data-date="${date}"]`).getByRole('img', { name: 'Mira is taking it' })
  ).toBeVisible();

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

test('⚠️ one person’s two events at once: marked on the day, both of them', async ({ as, board }) => {
  const { date: today, ym } = thisMonth();
  const month = (await (await board.admin.api('/api/month?ym=' + ym)).json()) as {
    events: { start: string; end: string }[];
  };
  const next = (d: string) => new Date(Date.parse(d + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);
  let date = today;
  for (let d = today; d.startsWith(ym); d = next(d))
    if (!month.events.some(e => e.start <= d && e.end >= d)) {
      date = d;
      break;
    }
  const chores = await (await board.admin.api('/api/chores')).json();
  family = chores;
  const saved = await board.admin.post('/api/chores/save', {
    people: [...chores.people.filter((p: { id: string }) => p.id !== 'tkzoe'), { id: 'tkzoe', name: 'Zoe', kid: true }],
    chores: chores.chores
  });
  expect(saved.status).toBe(200);
  for (const [title, time, minutes] of [
    ['Zoe piano', '16:00', 60],
    ['Zoe swim', '16:30', 30],
    ['Zoe art', '18:00', 30]
  ] as const)
    added.push({
      href: (await (await board.admin.post('/api/events', { title, date, allDay: false, time, minutes })).json()).href,
      date
    });
  const wall = await as('wall', { path: '/' });
  const day = wall.locator(`#grid [data-date="${date}"]`);
  await expect(day.getByRole('img', { name: 'At the same time as another' })).toHaveCount(2);
  await expect(day.locator('.ev', { hasText: 'Zoe art' }).getByRole('img', { name: /same time/ })).toHaveCount(0);
  expect(wall.errors).toEqual([]);
});
