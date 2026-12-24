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
  await expect(fam.getByRole('button', { name: 'Milk' })).toBeVisible();
  await fam.getByLabel('🥫 Put what I tick in the pantry').check();
  await fam.getByRole('button', { name: 'Penne' }).click();
  await expect(fam.getByRole('button', { name: /Penne/ })).toHaveAttribute('aria-pressed', 'true');
  const pantry = await (await board.admin.api('/api/pantry')).json();
  expect(pantry.items.map((i: { name: string }) => i.name)).toContain('Penne');
  await fam.getByRole('button', { name: 'Clear the ticked ones' }).click();
  await expect(fam.getByRole('button', { name: /Penne/ })).toHaveCount(0);
  await expect(fam.getByRole('button', { name: /pine nuts/ })).toBeVisible();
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
