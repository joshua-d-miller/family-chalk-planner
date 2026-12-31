/*
===============================================================================
 Family Chalk Planner | Tests | Browser | shopping.spec.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🛒 The shopping list from a family screen: a meal's ingredients, the
     meal plan's put on the list (less what the pantry has), ticked off
     into the pantry, and the ticked ones cleared.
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

test('meal plan to shopping list to pantry', async ({ as, board }) => {
  await board.admin.post('/api/pantry/item', { item: { name: 'Basil', loc: 'fridge' } });
  const fam = await as('family', { path: '/meals' });
  await fam.getByRole('button', { name: '+ Meal' }).click();
  await fam.getByLabel('What’s for dinner').fill('Pesto pasta');
  await fam.getByLabel(/Ingredients/).fill('Penne, basil, pine nuts');
  await fam.getByRole('button', { name: 'Save' }).click();
  await fam.getByRole('button', { name: '🛒 Add to the shopping list' }).click();
  await expect(fam.getByRole('status')).toContainText('Added Penne, pine nuts');
  await expect(fam.getByRole('status')).toContainText('In the pantry: basil');

  // the meal remembers them
  await fam.getByRole('button', { name: 'Change Pesto pasta' }).click();
  await expect(fam.getByLabel(/Ingredients/)).toHaveValue('Penne, basil, pine nuts');
  await fam.getByRole('button', { name: 'Cancel' }).click();

  await fam.goto(fam.url().replace(/meals$/, 'shopping'));
  await fam.getByLabel('Add').fill('Milk');
  await fam.getByRole('button', { name: '+ Add' }).click();
  await expect(fam.getByRole('button', { name: 'Milk', exact: true })).toBeVisible();
  await fam.getByLabel('🥫 Put what I tick in the pantry').check();
  await fam.getByRole('button', { name: 'Penne', exact: true }).click();
  await expect(fam.getByRole('button', { name: /^Penne/ })).toHaveAttribute('aria-pressed', 'true');
  const pantry = await (await board.admin.api('/api/pantry')).json();
  expect(pantry.items.map((i: { name: string }) => i.name)).toContain('Penne');
  await fam.getByRole('button', { name: 'Clear the ticked ones' }).click();
  await expect(fam.getByRole('button', { name: /^Penne/ })).toHaveCount(0);
  await expect(fam.getByRole('button', { name: /^pine nuts/ })).toBeVisible();
});

test('🛒 in the Notes column: what’s still to get, on the wall', async ({ as, board }) => {
  await board.admin.post('/api/shopping/item', { name: 'Oat milk' });
  await board.admin.post('/api/right-pages', { view: 'month', pages: ['info', 'shopping'] });
  try {
    const wall = await as('wall');
    await expect(wall.locator('.nslot-shopping')).toContainText('Shopping List');
    await expect(wall.locator('.nslot-shopping li', { hasText: 'Oat milk' })).toBeVisible();
    expect(wall.errors).toEqual([]);
  } finally {
    await board.admin.post('/api/right-pages', { view: 'month', pages: ['info', 'meals', 'jars'] });
  }
});

test('how much, and by aisle: the aisle remembered for next time', async ({ as }) => {
  const fam = await as('family', { path: '/shopping' });
  await fam.getByLabel('Add').fill('Cheddar');
  await fam.getByLabel('How much').fill('1 lb');
  await fam.getByRole('button', { name: '+ Add' }).click();
  await expect(fam.getByRole('button', { name: /Cheddar\s*1 lb/ })).toBeVisible();
  await fam.getByRole('button', { name: 'Change Cheddar' }).click();
  await fam.locator('#shopSheet').getByLabel('Aisle').fill('Dairy');
  await fam.locator('#shopSheet').getByRole('button', { name: 'Save' }).click();
  await expect(fam.locator('section', { has: fam.getByRole('heading', { name: 'Dairy' }) })).toContainText('Cheddar');
  // bought, cleared, and back next week: still in Dairy
  await fam
    .getByRole('button', { name: /Cheddar/ })
    .first()
    .click();
  await fam.getByRole('button', { name: 'Clear the ticked ones' }).click();
  await expect(fam.getByRole('button', { name: /Cheddar/ })).toHaveCount(0);
  await fam.getByLabel('Add').fill('cheddar');
  await fam.getByRole('button', { name: '+ Add' }).click();
  await expect(fam.locator('section', { has: fam.getByRole('heading', { name: 'Dairy' }) })).toContainText('cheddar');
  expect(fam.errors).toEqual([]);
});
