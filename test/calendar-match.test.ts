/*
===============================================================================
 Family Chalk Planner | Tests | calendar-match.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     Which of Home Assistant's calendars is the same as one the board
     already reads: by their events (the same Google calendar is called
     something else in Home Assistant), by name only when a calendar has
     no events to compare, and never one Home Assistant calendar twice.
     Home Assistant's times are read in the board's time zone.

 Used by:
     npm test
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
import { matchCalendars, pairsWithHa } from '../server/calendar/match.ts';

const ev = (title: string, start: string, hm: string | null = null) => ({ title, start, hm });
const family = [
  ev('Soccer', '2026-10-10', '09:00'),
  ev('Field trip', '2026-10-16'),
  ev('Piano', '2026-10-20', '16:00')
];

test('pairs by events, not names', () => {
  const pairs = matchCalendars(
    [{ id: 'main', name: 'Family', events: family }],
    [
      { id: 'calendar.family_2', name: 'Family', events: [ev('Dentist', '2026-10-02', '10:00')] },
      { id: 'calendar.smith_family', name: 'Smith family', events: family }
    ]
  );
  assert.deepEqual(pairs, [{ board: 'main', ha: 'calendar.smith_family' }]);
});

test('fewer than half the events shared: no pair', () => {
  const pairs = matchCalendars(
    [{ id: 'main', name: 'Family', events: family }],
    [{ id: 'calendar.other', name: 'Other', events: [family[0]] }]
  );
  assert.deepEqual(pairs, [{ board: 'main', ha: null }]);
});

test('half shared is enough', () => {
  const two = family.slice(0, 2);
  const pairs = matchCalendars(
    [{ id: 'main', name: 'Family', events: two }],
    [{ id: 'calendar.x', name: 'X', events: [two[0]] }]
  );
  assert.deepEqual(pairs, [{ board: 'main', ha: 'calendar.x' }]);
});

test('a calendar with no events pairs by its name, case and spaces aside', () => {
  const pairs = matchCalendars(
    [{ id: 'cal:Kids', name: 'Kids ', events: [] }],
    [
      { id: 'calendar.work', name: 'Work', events: [] },
      { id: 'calendar.kids', name: 'kids', events: [] }
    ]
  );
  assert.deepEqual(pairs, [{ board: 'cal:Kids', ha: 'calendar.kids' }]);
});

test('one Home Assistant calendar is never used twice', () => {
  const pairs = matchCalendars(
    [
      { id: 'main', name: 'Family', events: family },
      { id: 'cal:Copy', name: 'Copy', events: family }
    ],
    [{ id: 'calendar.family', name: 'Family', events: family }]
  );
  assert.deepEqual(pairs, [
    { board: 'main', ha: 'calendar.family' },
    { board: 'cal:Copy', ha: null }
  ]);
});

test('Home Assistant in another time zone: its times read in the board’s', async () => {
  const { makeClock } = await import('../server/dates.ts');
  const clock = makeClock({ timeZone: 'America/New_York', time24: false, weekStart: 0, southern: false });
  const ha = {
    calendars: async () => [{ id: 'calendar.family', name: 'Family' }],
    // 1:30pm in Los Angeles is 4:30pm in New York; 11pm there is the next day here
    events: async () => [
      { summary: 'Swim class', start: { dateTime: '2027-03-09T13:30:00-08:00' }, end: {} },
      { summary: 'Late call', start: { dateTime: '2027-03-09T23:00:00-08:00' }, end: {} }
    ]
  };
  const pairs = await pairsWithHa({
    ha: ha as unknown as Parameters<typeof pairsWithHa>[0]['ha'],
    eventsForMonth: async ym =>
      ym === '2027-03'
        ? [
            { title: 'Swim class', start: '2027-03-09', hm: '16:30' },
            { title: 'Late call', start: '2027-03-10', hm: '02:00' }
          ]
        : [],
    months: ['2027-03', '2027-04'],
    main: 'Calendar',
    others: [],
    zoned: clock.zoned
  });
  assert.deepEqual(
    pairs.map(p => [p.board, p.ha]),
    [['main', 'calendar.family']]
  );
});
