/*
===============================================================================
 Family Chalk Planner | Tests | decorate.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🎀 The board decorates itself (server/decorate.ts, web/src/lib/
     decorate.ts): off until turned on; the week before a holiday with a
     border of its own, that border and a few of its pictures, gone the
     day after; a holiday with none skipped; one taken down stays down;
     birthdays only when picked. Turning it on and taking one down: a
     family screen, as with the rest of the board style; never the wall.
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
import { upNow } from '../web/src/lib/decorate.ts';
import { client, makeAdmin, startServer } from './helpers.ts';

const hol = (title: string, start: string) => ({ title, start, end: start, holiday: true, allDay: true });

test('the week before a holiday with a border: its border and pictures; gone after', () => {
  const events = [
    hol('Halloween', '2027-10-31'),
    hol('Clocks fall back', '2027-11-07'),
    hol('Thanksgiving', '2027-11-25')
  ];
  const on = { on: true, birthdays: false, down: [] as string[] };
  assert.equal(upNow('2027-10-23', events, on), null, 'more than a week before');
  const h = upNow('2027-10-24', events, on)!;
  assert.equal(h.title, 'Halloween');
  assert.equal(h.date, '2027-10-31');
  assert.ok(h.border.items.includes('jack-o-lantern'));
  assert.equal(h.pictures.length, 3);
  assert.equal(upNow('2027-10-31', events, on)?.title, 'Halloween', 'on the day');
  assert.equal(upNow('2027-11-01', events, on), null, 'gone after; clocks have no border');
  assert.equal(upNow('2027-11-20', events, on)?.title, 'Thanksgiving');
  // off, or taken down for this one
  assert.equal(upNow('2027-10-30', events, { ...on, on: false }), null);
  assert.equal(upNow('2027-10-30', events, { ...on, down: [h.key] }), null);
  assert.equal(upNow('2027-10-30', events, { ...on, down: ['Halloween|2026-10-31'] })?.title, 'Halloween');
});

test('birthdays: only when picked; a holiday first', () => {
  const events = [{ title: 'Theo’s birthday', start: '2027-03-09', end: '2027-03-09', allDay: true }];
  const on = { on: true, birthdays: false, down: [] as string[] };
  assert.equal(upNow('2027-03-05', events, on), null);
  const b = upNow('2027-03-05', events, { ...on, birthdays: true })!;
  assert.equal(b.title, 'Theo’s birthday');
  assert.ok(b.border.items.includes('birthday-cake'));
  const both = [...events, hol('St. Patrick’s Day', '2027-03-17'), hol("St. Patrick's Day", '2027-03-08')];
  assert.equal(upNow('2027-03-05', both, { ...on, birthdays: true })?.title, "St. Patrick's Day", 'the nearer one');
});

test('the setting: turned on, one taken down; a screen that only views can’t', async () => {
  const PORT = 4003,
    at = `http://127.0.0.1:${PORT}`;
  const b = await startServer(PORT, { HOLIDAYS: 'none' });
  try {
    const ed = client(at, (await makeAdmin(at, b.data)).cookie);
    assert.deepEqual(await (await ed.api('/api/decorate')).json(), { on: false, birthdays: false, down: [] });
    assert.equal((await ed.post('/api/decorate', { on: true, birthdays: true })).status, 200);
    assert.equal((await ed.post('/api/decorate/down', { key: 'Halloween|2027-10-31' })).status, 200);
    assert.equal((await ed.post('/api/decorate/down', { key: 'x'.repeat(300) })).status, 400);
    assert.deepEqual(await (await ed.api('/api/decorate')).json(), {
      on: true,
      birthdays: true,
      down: ['Halloween|2027-10-31']
    });
    assert.notEqual((await client(at, '').post('/api/decorate', { on: false })).status, 200);
  } finally {
    await b.stop();
  }
});
