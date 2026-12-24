/*
===============================================================================
 Family Chalk Planner | Tests | Browser | rundown.spec.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     📋 My rundown: a signed-in grown-up says who they are (⚙️ Settings →
     🙋 I'm…), then sees what's theirs (an event given to them, marked new,
     and a lunch still to pack) with everyone else's under it, lighter: on a
     tablet's page with a tab per grown-up, and under Mine in a phone's
     List.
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

test('I’m…, then my rundown on a tablet and under Mine on a phone', async ({ as, board }) => {
  const { date } = thisMonth();
  const chores = await (await board.admin.api('/api/chores')).json();
  const others = chores.people.filter((p: { id: string }) => !['rdnell', 'rdomar', 'rdivy'].includes(p.id));
  family = chores;
  const saved = await board.admin.post('/api/chores/save', {
    people: [
      ...others,
      { id: 'rdnell', name: 'Nell' },
      { id: 'rdomar', name: 'Omar' },
      { id: 'rdivy', name: 'Ivy', kid: true }
    ],
    chores: chores.chores
  });
  expect(saved.status).toBe(200);
  added.push({
    href: (
      await (
        await board.admin.post('/api/events', { title: 'Vet visit', date, allDay: false, time: '10:00', minutes: 30 })
      ).json()
    ).href,
    date
  });
  added.push({
    href: (
      await (
        await board.admin.post('/api/events', { title: 'Book club', date, allDay: false, time: '19:00', minutes: 60 })
      ).json()
    ).href,
    date
  });
  const month = await (await board.admin.api('/api/month?ym=' + date.slice(0, 7))).json();
  const vet = month.events.find((e: { title: string }) => e.title === 'Vet visit');
  await board.admin.post('/api/taking', { key: `${vet.cal || ''}|${vet.uid}|`, who: 'rdnell' });
  await board.admin.post('/api/packed', { kid: 'rdivy', date, items: ['Sandwich'] });

  const tab = await as('tablet', { path: '/settings' });
  await tab.getByRole('combobox', { name: 'I’m', exact: true }).selectOption({ label: 'Nell' });
  await tab.goto(tab.url().replace(/settings$/, 'rundown'));
  await expect(tab.getByRole('tab', { name: 'Nell' })).toHaveAttribute('aria-selected', 'true');
  const today = tab.locator('.rday').first();
  await expect(today.locator('.rline', { hasText: 'Vet visit' })).toContainText('new');
  await expect(today).toContainText(/Ivy\s*Lunch to pack/);
  await expect(today.locator('.rothers')).toContainText('Book club');
  await expect(today.locator('.rothers')).not.toContainText('Vet visit');
  // Omar's: the lunch to pack is everyone's; the vet is Nell's
  await tab.getByRole('tab', { name: 'Omar' }).click();
  await expect(tab.locator('.rday').first()).toContainText(/Ivy\s*Lunch to pack/);
  await expect(tab.locator('.rday').first().locator('.rothers')).toContainText('Vet visit · Nell');

  const phone = await as('phone', { path: '/edit' });
  await phone.locator('#agenda').getByRole('radio', { name: 'Mine' }).click();
  await expect(phone.locator('#agenda .rday').first()).toContainText('Vet visit');
  await phone.locator('#agenda').getByRole('radio', { name: 'Everyone' }).click();
  await expect(phone.locator('#agenda .mday').first()).toContainText('Book club');
  expect(tab.errors.concat(phone.errors)).toEqual([]);
});
