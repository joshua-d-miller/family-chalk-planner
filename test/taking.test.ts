/*
===============================================================================
 Family Chalk Planner | Tests | taking.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🙋 Who's taking what: each event knows itself (calendar, UID and a
     repeating one's own date), who's taking it is kept on the board and
     never written into the event, and a signed-in person says who they
     are once ("I'm…").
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
import { makeIcal } from '../server/calendar/ical.ts';
import { makeClock } from '../server/dates.ts';
import { eventKey, seriesKey, takerOf } from '../shared/taking.ts';
import { client, makeAdmin, startServer } from './helpers.ts';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------- //
// | Each event knows itself | //
// ------------------------- //
const ny = makeClock({ timeZone: 'America/New_York', time24: false, weekStart: 0, southern: false });
const ics = (body: string) =>
  `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//test//EN\r\n${body}\r\nEND:VCALENDAR\r\n`.replace(/\r?\n/g, '\r\n');

test('an event carries its UID; a repeating one its own date, kept when that one is moved', () => {
  const text = ics(`BEGIN:VEVENT
UID:swim
DTSTAMP:20260101T000000Z
SUMMARY:Swim
DTSTART:20270104T210000Z
DTEND:20270104T220000Z
RRULE:FREQ=WEEKLY;COUNT=3
END:VEVENT
BEGIN:VEVENT
UID:swim
DTSTAMP:20260101T000000Z
RECURRENCE-ID:20270111T210000Z
SUMMARY:Swim
DTSTART:20270112T210000Z
DTEND:20270112T220000Z
END:VEVENT
BEGIN:VEVENT
UID:dentist
DTSTAMP:20260101T000000Z
SUMMARY:Dentist
DTSTART:20270105T150000Z
DTEND:20270105T160000Z
END:VEVENT`);
  const out = makeIcal(ny).eventsFromIcs(
    text,
    null,
    new Date('2027-01-01T00:00:00Z'),
    new Date('2027-02-01T00:00:00Z'),
    []
  );
  assert.deepEqual(
    out.map(e => `${e.title} ${e.start} ${e.uid} ${e.occ ?? '-'}`),
    [
      'Swim 2027-01-04 swim 2027-01-04',
      'Swim 2027-01-12 swim 2027-01-11',
      'Swim 2027-01-18 swim 2027-01-18',
      'Dentist 2027-01-05 dentist -'
    ]
  );
});

test('the key: its calendar, its UID and a repeating one’s date; the series’ own key', () => {
  assert.equal(eventKey({ uid: 'swim', occ: '2027-01-11', cal: 'Kids' }), 'Kids|swim|2027-01-11');
  assert.equal(eventKey({ uid: 'dentist' }), '|dentist|');
  assert.equal(eventKey({}), null, 'no UID: nobody can take it');
  assert.equal(seriesKey({ uid: 'swim', occ: '2027-01-11', cal: 'Kids' }), 'Kids|swim|*');
  // this one's own wins over every time; '' is "nobody, just this one"
  const t = { 'Kids|swim|*': { who: 'mom' }, 'Kids|swim|2027-01-18': { who: '' } };
  assert.equal(takerOf(t, { uid: 'swim', occ: '2027-01-11', cal: 'Kids' }), 'mom');
  assert.equal(takerOf(t, { uid: 'swim', occ: '2027-01-18', cal: 'Kids' }), null);
});

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------------ //
// | Kept on the board, never in the event | //
// ------------------------------------ //
const PORT = 3974;
const at = `http://127.0.0.1:${PORT}`;
let board: Awaited<ReturnType<typeof startServer>>;
let ed: ReturnType<typeof client>;
type View = { takers: Record<string, { who: string; by: string | null; at: number }>; me: string | null };
const view = async (who = ed) => (await (await who.api('/api/taking')).json()) as View;
const people = (list: { id: string; name: string; kid?: boolean }[]) =>
  ed.post('/api/chores/save', { people: list, chores: [] });
const FAMILY = [
  { id: 'mom', name: 'Mom' },
  { id: 'dad', name: 'Dad' },
  { id: 'sam', name: 'Sam', kid: true }
];

test.before(async () => {
  board = await startServer(PORT, { HOLIDAYS: 'none' });
  ed = client(at, (await makeAdmin(at, board.data)).cookie);
  await people(FAMILY);
});
test.after(() => board.stop());

test('“I’m…” once, for a signed-in person; only someone on the family list', async () => {
  assert.equal((await view()).me, null);
  assert.equal((await ed.post('/api/account/me', { person: 'zed' })).status, 400);
  assert.equal((await ed.post('/api/account/me', { person: 'dad' })).status, 200);
  assert.equal((await view()).me, 'dad');
});

test('given out, every time or just this one, and given back to nobody', async () => {
  assert.equal((await ed.post('/api/taking', { key: '|swim|2027-01-04', who: 'mom', every: true })).status, 200);
  let v = await view();
  assert.deepEqual(Object.keys(v.takers), ['|swim|*']);
  assert.equal(v.takers['|swim|*'].who, 'mom');
  assert.equal(v.takers['|swim|*'].by, 'dad', 'who gave it: the one signed in, as they said they are');
  await ed.post('/api/taking', { key: '|swim|2027-01-11', who: 'dad' }); // just this one
  await ed.post('/api/taking', { key: '|swim|2027-01-18', who: null }); // nobody, just this one
  v = await view();
  assert.equal(v.takers['|swim|2027-01-11'].who, 'dad');
  assert.equal(v.takers['|swim|2027-01-18'].who, '');
  // every time again: the ones of its own go
  await ed.post('/api/taking', { key: '|swim|2027-01-11', who: 'sam', every: true });
  v = await view();
  assert.deepEqual(Object.keys(v.takers).sort(), ['|swim|*']);
  assert.equal(v.takers['|swim|*'].who, 'sam', 'anyone on the family list, kids too');
  await ed.post('/api/taking', { key: '|swim|2027-01-11', who: null, every: true });
  assert.deepEqual((await view()).takers, {});
});

test('a key that isn’t one, or someone not on the list: refused', async () => {
  for (const body of [
    { key: 'nope', who: 'mom' },
    { key: '|swim|2027-13-01', who: 'mom' },
    { key: '|swim|', who: 'zed' }
  ])
    assert.equal((await ed.post('/api/taking', body)).status, 400, JSON.stringify(body));
  assert.equal((await ed.post('/api/taking', { key: 'Kids|dentist|', who: 'mom' })).status, 200);
});

test('someone taken off the family list: theirs back to nobody', async () => {
  await ed.post('/api/taking', { key: '|bake-sale|', who: 'dad' });
  await people(FAMILY.filter(p => p.id !== 'dad'));
  const v = await view();
  assert.equal(v.takers['|bake-sale|'], undefined);
  assert.equal(v.me, null, 'and “I’m…” with them');
  await people(FAMILY);
});

test('a screen that only views can’t give events out', async () => {
  assert.notEqual((await client(at, '').post('/api/taking', { key: '|x|', who: 'mom' })).status, 200);
  assert.notEqual((await client(at, '').post('/api/account/me', { person: 'mom' })).status, 200);
});
