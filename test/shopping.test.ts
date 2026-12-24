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

type Item = { id: string; name: string; done: boolean; amount?: string; aisle?: string };
const list = async () =>
  (await (await ed.api('/api/shopping')).json()) as { items: Item[]; ha: boolean; aisles: string[] };
const add = async (name: string) => ed.post('/api/shopping/item', { name });

test.before(async () => {
  board = await startServer(PORT, { HOLIDAYS: 'none' });
  ed = client(at, (await makeAdmin(at, board.data)).cookie);
});
test.after(() => board.stop());

test('the board keeps its own list: add, no doubles, nothing blank', async () => {
  assert.deepEqual(await list(), { items: [], ha: false, aisles: [] });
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

test('how much of each, and its aisle, remembered by its name', async () => {
  const r = await ed.post('/api/shopping/item', { name: 'Flour', amount: '5 lb' });
  assert.equal(r.status, 200);
  let flour = (await list()).items.find(i => i.name === 'Flour')!;
  assert.equal(flour.amount, '5 lb');
  // added again with another amount: the new one
  await ed.post('/api/shopping/item', { name: 'flour', amount: '2 lb' });
  flour = (await list()).items.find(i => i.name === 'Flour')!;
  assert.equal(flour.amount, '2 lb');
  // changed: how much, and its aisle
  assert.equal((await ed.post('/api/shopping/change', { id: flour.id, amount: '', aisle: 'Baking' })).status, 200);
  flour = (await list()).items.find(i => i.name === 'Flour')!;
  assert.equal(flour.amount, undefined);
  assert.equal(flour.aisle, 'Baking');
  assert.deepEqual((await list()).aisles, ['Baking']);
  // bought and cleared; next week it's in Baking already
  await ed.post('/api/shopping/check', { id: flour.id, done: true });
  await ed.post('/api/shopping/clear', {});
  await ed.post('/api/shopping/item', { name: 'FLOUR' });
  assert.equal((await list()).items.find(i => i.name === 'FLOUR')!.aisle, 'Baking');
  assert.equal((await ed.post('/api/shopping/change', { id: 'nope', aisle: 'x' })).status, 400);
});

test('a screen that only views can’t change the list', async () => {
  const anon = client(at, '');
  assert.notEqual((await anon.post('/api/shopping/item', { name: 'Eggs' })).status, 200);
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------------------------------------- //
// | With Home Assistant: its to-do list is the list, not a copy | //
// ------------------------------------------------------------- //
test('Home Assistant’s list is the list: read, add, tick, clear — kept there, not on the board', async () => {
  const mockHa = await import('./mock-homeassistant.ts');
  const ha = await mockHa.start(5969);
  ha.state().todos['todo.shopping_list'] = {
    name: 'Shopping List',
    items: [{ uid: 't-eggs', summary: 'Eggs', status: 'needs_action' }]
  };
  const P = 3970,
    at2 = `http://127.0.0.1:${P}`;
  const b = await startServer(P, {
    HOLIDAYS: 'none',
    HA_URL: 'http://127.0.0.1:5969',
    HA_TOKEN: 'test',
    HA_SHOPPING_LIST: 'todo.shopping_list'
  });
  try {
    const a = client(at2, (await makeAdmin(at2, b.data)).cookie);
    const get = async () => (await (await a.api('/api/shopping')).json()) as { items: Item[]; ha: boolean };
    assert.deepEqual(await get(), { items: [{ id: 't-eggs', name: 'Eggs', done: false }], ha: true, aisles: [] });
    await a.post('/api/shopping/item', { name: 'eggs' }); // there already
    await a.post('/api/shopping/item', { name: 'Bread', amount: '2 loaves' });
    const kept = ha.state().todos['todo.shopping_list'].items;
    assert.equal(kept.find(i => i.summary === 'Bread')?.description, '2 loaves'); // how much: the item's description
    assert.equal((await get()).items.find(i => i.name === 'Bread')?.amount, '2 loaves');
    assert.deepEqual(
      kept.map(i => i.summary),
      ['Eggs', 'Bread']
    );
    assert.equal((await a.post('/api/shopping/check', { id: 't-eggs', done: true, pantry: true })).status, 200);
    assert.equal(kept[0].status, 'completed');
    const pantry = await (await a.api('/api/pantry')).json();
    assert.ok(pantry.items.some((p: { name: string }) => p.name === 'Eggs'));
    await a.post('/api/shopping/clear', {});
    assert.deepEqual(
      ha.state().todos['todo.shopping_list'].items.map(i => i.summary),
      ['Bread']
    );
    const db = new (await import('node:sqlite')).DatabaseSync(b.data + '/chalkboard.db');
    assert.equal((db.prepare('SELECT COUNT(*) AS n FROM shopping').get() as { n: number }).n, 0, 'no copy');
    db.close();
    // Home Assistant away: said plainly
    ha.server.close();
    ha.server.closeAllConnections();
    const r = await a.api('/api/shopping');
    assert.equal(r.status, 502);
  } finally {
    await b.stop();
    ha.server.close();
  }
});
