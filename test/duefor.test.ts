/*
===============================================================================
 Family Chalk Planner | Tests | duefor.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🦷 Due for (server/duefor.ts): a check-up that comes round is due when
     nothing on the calendar matches it in the time it comes round, back or
     ahead. Booked one ahead, or had one lately: not due. The list is
     saved, changed and taken off by family screens, never by one that
     only views.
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
import { dueOf } from '../server/duefor.ts';
import { client, makeAdmin, startServer } from './helpers.ts';

const dentist = { id: 'd1', title: 'Dentist', words: ['dentist', 'dental'], every: 6, unit: 'months' as const };
const ev = (title: string, start: string) => ({ title, start });

test('due when nothing matches in the last 6 months or ahead', () => {
  const today = '2027-03-09';
  assert.deepEqual(dueOf(dentist, [], today), { last: null, next: null, due: true });
  // had one in October: not due until April
  assert.deepEqual(dueOf(dentist, [ev('Ivy dentist', '2026-10-12')], today), {
    last: '2026-10-12',
    next: null,
    due: false
  });
  // had one last June: due
  assert.equal(dueOf(dentist, [ev('Dental cleaning', '2026-06-01')], today).due, true);
  // booked one ahead: not due
  assert.deepEqual(dueOf(dentist, [ev('DENTIST', '2027-04-20'), ev('Swim', '2027-03-01')], today), {
    last: null,
    next: '2027-04-20',
    due: false
  });
  // every 6 weeks
  const hair = { ...dentist, words: ['haircut'], every: 6, unit: 'weeks' as const };
  assert.equal(dueOf(hair, [ev('Haircut', '2027-01-20')], today).due, true);
  assert.equal(dueOf(hair, [ev('Haircut', '2027-02-10')], today).due, false);
});

test('the list: saved, changed, taken off; a screen that only views can’t', async () => {
  const PORT = 4001,
    at = `http://127.0.0.1:${PORT}`;
  const b = await startServer(PORT, { HOLIDAYS: 'none' });
  try {
    const ed = client(at, (await makeAdmin(at, b.data)).cookie);
    const r = await ed.post('/api/duefor', { title: 'Dentist', words: 'dentist, dental', every: 6, unit: 'months' });
    assert.equal(r.status, 200);
    let v = await (await ed.api('/api/duefor')).json();
    assert.equal(v.items.length, 1);
    assert.deepEqual(v.items[0].words, ['dentist', 'dental']);
    assert.equal(v.items[0].due, true);
    const id = v.items[0].id;
    await ed.post('/api/duefor', { id, title: 'Dentist', words: 'dentist', every: 12, unit: 'months' });
    v = await (await ed.api('/api/duefor')).json();
    assert.equal(v.items[0].every, 12);
    assert.equal((await ed.post('/api/duefor', { title: '', words: 'x', every: 6, unit: 'months' })).status, 400);
    assert.equal((await ed.post('/api/duefor', { title: 'X', words: 'x', every: 99, unit: 'months' })).status, 400);
    assert.equal((await ed.post('/api/duefor', { title: 'X', words: 'x', every: 2, unit: 'years' })).status, 400);
    assert.notEqual(
      (await client(at, '').post('/api/duefor', { title: 'X', words: 'x', every: 2, unit: 'weeks' })).status,
      200
    );
    await ed.post('/api/duefor/delete', { id });
    assert.deepEqual((await (await ed.api('/api/duefor')).json()).items, []);
  } finally {
    await b.stop();
  }
});
