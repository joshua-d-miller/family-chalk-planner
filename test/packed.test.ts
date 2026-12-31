/*
===============================================================================
 Family Chalk Planner | Tests | packed.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🎒 Packed lunches: per kid per school day, nobody's unless someone
     chooses, ticked packed by whoever gets to it, and their items on the
     shopping list.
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

const PORT = 3972;
const at = `http://127.0.0.1:${PORT}`;
let board: Awaited<ReturnType<typeof startServer>>;
let ed: ReturnType<typeof client>;
const MON = '2027-01-04';
type View = {
  kids: { id: string; name: string }[];
  grownups: { id: string; name: string }[];
  lunches: { kid: string; date: string; items: string[]; packed: boolean; who: string | null }[];
  last: Record<string, string[]>;
};
const view = async (from = MON) => (await (await ed.api(`/api/packed?from=${from}&days=7`)).json()) as View;

test.before(async () => {
  board = await startServer(PORT, { HOLIDAYS: 'none' });
  ed = client(at, (await makeAdmin(at, board.data)).cookie);
  await ed.post('/api/chores/save', {
    people: [
      { id: 'mom', name: 'Mom' },
      { id: 'dad', name: 'Dad' },
      { id: 'lily', name: 'Lily', kid: true },
      { id: 'sam', name: 'Sam', kid: true }
    ],
    chores: []
  });
});
test.after(() => board.stop());

test('the kids and the grown-ups, and no lunches yet', async () => {
  const v = await view();
  assert.deepEqual(
    v.kids.map(k => k.name),
    ['Lily', 'Sam']
  );
  assert.deepEqual(
    v.grownups.map(k => k.name),
    ['Mom', 'Dad']
  );
  assert.deepEqual(v.lunches, []);
});

test('a lunch to pack: nobody’s until someone chooses, packed by whoever gets to it', async () => {
  assert.equal(
    (await ed.post('/api/packed', { kid: 'lily', date: MON, items: ['PB&J', ' apple ', '', 'Apple'] })).status,
    200
  );
  let l = (await view()).lunches[0];
  assert.deepEqual(l, { kid: 'lily', date: MON, items: ['PB&J', 'apple'], packed: false, who: null });
  await ed.post('/api/packed', { kid: 'lily', date: MON, items: l.items, who: 'dad' });
  assert.equal((await view()).lunches[0].who, 'dad');
  await ed.post('/api/packed/check', { kid: 'lily', date: MON, packed: true });
  l = (await view()).lunches[0];
  assert.equal(l.packed, true);
  assert.deepEqual(l.items, ['PB&J', 'apple'], 'ticking keeps what it is');
});

test('not a kid, not a day, or someone not on the board: refused', async () => {
  assert.equal((await ed.post('/api/packed', { kid: 'mom', date: MON, items: ['x'] })).status, 400);
  assert.equal((await ed.post('/api/packed', { kid: 'sam', date: '2027-13-01', items: ['x'] })).status, 400);
  assert.equal((await ed.post('/api/packed', { kid: 'sam', date: MON, items: ['x'], who: 'zed' })).status, 400);
  assert.equal((await ed.post('/api/packed/check', { kid: 'sam', date: MON, packed: true })).status, 404);
});

test('only the days asked for; no items takes it off', async () => {
  await ed.post('/api/packed', { kid: 'sam', date: '2027-01-12', items: ['Crackers'] });
  assert.equal((await view()).lunches.length, 1, 'the 12th is the week after');
  assert.equal((await view('2027-01-11')).lunches.length, 1);
  await ed.post('/api/packed', { kid: 'sam', date: '2027-01-12', items: [] });
  assert.equal((await view('2027-01-11')).lunches.length, 0);
});

test('same as last time: each kid’s last lunch before the days asked for', async () => {
  await ed.post('/api/packed', { kid: 'sam', date: '2027-02-01', items: ['Pasta', 'grapes'] });
  await ed.post('/api/packed', { kid: 'sam', date: '2027-02-03', items: ['Wrap'] });
  assert.deepEqual((await view('2027-02-08')).last, { lily: ['PB&J', 'apple'], sam: ['Wrap'] });
  assert.deepEqual((await view('2027-02-03')).last.sam, ['Pasta', 'grapes']); // (before the 3rd)
  await ed.post('/api/packed', { kid: 'sam', date: '2027-02-01', items: [] });
  await ed.post('/api/packed', { kid: 'sam', date: '2027-02-03', items: [] });
});

test('the week’s lunches to pack go on the shopping list, less the pantry’s', async () => {
  await ed.post('/api/packed', { kid: 'sam', date: '2027-01-05', items: ['Yogurt', 'Apple'] });
  await ed.post('/api/pantry/item', { item: { name: 'Yogurt', loc: 'fridge' } });
  const r = await (await ed.post('/api/packed/shop', { from: MON, days: 7 })).json();
  // Lily's is packed already: only Sam's
  assert.deepEqual(r.added, ['Apple']);
  assert.deepEqual(r.inPantry, ['Yogurt']);
  const list = await (await ed.api('/api/shopping')).json();
  assert.deepEqual(
    list.items.map((i: { name: string }) => i.name),
    ['Apple']
  );
});

test('a kid taken off the board: their lunches go too; a grown-up taken off: back to nobody', async () => {
  await ed.post('/api/packed', { kid: 'sam', date: '2027-01-06', items: ['Pretzels'], who: 'mom' });
  const save = (people: { id: string; name: string; kid?: boolean }[]) =>
    ed.post('/api/chores/save', { people, chores: [] });
  await save([
    { id: 'dad', name: 'Dad' },
    { id: 'lily', name: 'Lily', kid: true },
    { id: 'sam', name: 'Sam', kid: true }
  ]);
  assert.equal((await view()).lunches.find(l => l.date === '2027-01-06')?.who, null, 'Mom’s: nobody’s now');
  await save([
    { id: 'dad', name: 'Dad' },
    { id: 'lily', name: 'Lily', kid: true }
  ]);
  assert.ok((await view()).lunches.every(l => l.kid === 'lily'));
  await ed.post('/api/chores/save', {
    people: [
      { id: 'mom', name: 'Mom' },
      { id: 'dad', name: 'Dad' },
      { id: 'lily', name: 'Lily', kid: true },
      { id: 'sam', name: 'Sam', kid: true }
    ],
    chores: []
  });
});

test('a screen that only views can’t change them', async () => {
  assert.notEqual((await client(at, '').post('/api/packed', { kid: 'lily', date: MON, items: ['x'] })).status, 200);
});
