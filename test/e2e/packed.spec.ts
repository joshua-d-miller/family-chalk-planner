/*
===============================================================================
 Family Chalk Planner | Tests | Browser | packed.spec.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🎒 Packed lunches from a family screen: pack one, say who's packing
     it, tick it packed, and put what's still to pack on the shopping list.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import { test, expect } from './fixtures.ts';

// the family list as it was (it holds 8 at most, and the next test file adds its own)
let family: { people: unknown[]; chores: unknown[] } | null = null;
test.afterEach(async ({ board }) => {
  if (family) await board.admin.post('/api/chores/save', { people: family.people, chores: family.chores });
  family = null;
});

test('pack a lunch, who packs it, packed, and onto the shopping list', async ({ as, board }) => {
  const chores = await (await board.admin.api('/api/chores')).json();
  const people = [...chores.people.filter((p: { id: string }) => !['pkivy', 'pkned'].includes(p.id))];
  family = chores;
  const saved = await board.admin.post('/api/chores/save', {
    people: [...people, { id: 'pkivy', name: 'Ivy', kid: true }, { id: 'pkned', name: 'Ned' }],
    chores: chores.chores
  });
  expect(saved.status).toBe(200);
  const fam = await as('family', { path: '/lunch' });
  const packed = fam.locator('.packed');
  await expect(packed.getByRole('heading', { name: /Packed lunches/ })).toBeVisible();
  await packed.getByRole('button', { name: 'Pack Ivy’s lunch' }).first().click();
  await fam.getByLabel('What goes in it').fill('Hummus, carrots');
  await fam.getByLabel('Who’s packing it').selectOption({ label: 'Ned' });
  await fam.getByRole('button', { name: 'Save' }).click();
  const lunch = packed.getByRole('button', { name: 'Ivy’s lunch: Hummus, carrots' });
  await expect(lunch).toContainText('Ned is packing it');
  await packed.getByRole('button', { name: '🛒 Add to the shopping list' }).click();
  await expect(packed.getByRole('status')).toContainText('Added Hummus, carrots');
  await lunch.click();
  await expect(lunch).toHaveAttribute('aria-pressed', 'true');
  await expect(lunch).toContainText('packed');
  const list = await (await board.admin.api('/api/shopping')).json();
  expect(list.items.map((i: { name: string }) => i.name)).toEqual(expect.arrayContaining(['Hummus', 'carrots']));
  // the next day: the same as last time, in one tap
  await packed.getByRole('button', { name: 'Same as last time for Ivy: Hummus, carrots' }).first().click();
  await expect(packed.getByRole('button', { name: 'Ivy’s lunch: Hummus, carrots' })).toHaveCount(2);
});
