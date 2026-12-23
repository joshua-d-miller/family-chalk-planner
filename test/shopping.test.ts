/*
===============================================================================
 Family Chalk Planner | Tests | shopping.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     The 🛒 shopping list: the board's own, and Home Assistant's when one is
     picked. Meals remember their ingredients by name; adding the meal
     plan's skips what's on the list already and what the pantry has;
     ticking one off can put it in the pantry.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { client, makeAdmin, startServer } from './helpers.ts';

const PORT = 3969;
const at = `http://127.0.0.1:${PORT}`;
let board: Awaited<ReturnType<typeof startServer>>;
let ed: ReturnType<typeof client>;

type Item = { id: string; name: string; done: boolean };
const list = async () => (await (await ed.api('/api/shopping')).json()) as { items: Item[]; ha: boolean };
const add = async (name: string) => ed.post('/api/shopping/item', { name });

test.before(async () => {
  board = await startServer(PORT, { HOLIDAYS: 'none' });
  ed = client(at, (await makeAdmin(at, board.data)).cookie);
});
test.after(() => board.stop());

test('the board keeps its own list: add, no doubles, nothing blank', async () => {
  assert.deepEqual(await list(), { items: [], ha: false });
  assert.equal((await add('Milk')).status, 200);
  assert.equal((await add('  milk ')).status, 200); // already on it
  assert.equal((await add('   ')).status, 400);
  assert.deepEqual(
    (await list()).items.map(i => i.name),
    ['Milk']
  );
});

test('a meal remembers its ingredients by name', async () => {
  const r = await ed.post('/api/meals/ingredients', {
    meal: 'Tacos',
    items: ['Tortillas', ' cheese ', '', 'Beef', 'beef']
  });
  assert.equal(r.status, 200);
  const got = await (await ed.api('/api/meals/ingredients?meal=' + encodeURIComponent('  TACOS'))).json();
  assert.deepEqual(got.items, ['Tortillas', 'cheese', 'Beef']);
  assert.deepEqual((await (await ed.api('/api/meals/ingredients?meal=Soup')).json()).items, []);
});

test('the meal plan’s ingredients: what the list has and what the pantry has are skipped', async () => {
  await ed.post('/api/meals/item', { meal: { t: 'tacos', day: 'mon' } });
  await ed.post('/api/meals/item', { meal: { t: 'Pancakes', day: 'tue', done: true } }); // eaten: skipped
  await ed.post('/api/meals/ingredients', { meal: 'Pancakes', items: ['Flour'] });
  await ed.post('/api/pantry/item', { item: { name: 'Cheese', loc: 'fridge' } });
  await add('beef');
  const r = await (await ed.post('/api/shopping/from-meals', {})).json();
  assert.deepEqual(r.added, ['Tortillas']);
  assert.deepEqual(r.inPantry, ['cheese']);
  assert.deepEqual(r.already, ['beef']); // as the list has it
  assert.deepEqual(
    r.items.map((i: Item) => i.name),
    ['Milk', 'beef', 'Tortillas']
  );
});

test('ticked off, into the pantry, and the ticked ones cleared', async () => {
  const milk = (await list()).items.find(i => i.name === 'Milk')!;
  assert.equal((await ed.post('/api/shopping/check', { id: milk.id, done: true, pantry: true })).status, 200);
  const pantry = await (await ed.api('/api/pantry')).json();
  assert.ok(pantry.items.some((p: { name: string; loc: string }) => p.name === 'Milk' && p.loc === 'pantry'));
  assert.equal((await list()).items.find(i => i.name === 'Milk')?.done, true);
  await ed.post('/api/shopping/clear', {});
  assert.deepEqual(
    (await list()).items.map(i => i.name),
    ['beef', 'Tortillas']
  );
});

test('a screen that only views can’t change the list', async () => {
  const anon = client(at, '');
  assert.notEqual((await anon.post('/api/shopping/item', { name: 'Eggs' })).status, 200);
});
