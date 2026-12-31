/*
===============================================================================
 Family Chalk Planner | Tests | clashes.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     ⚠️ Clashes (shared/clashes.ts): one person with two timed events at
     once, theirs by their name in it or given to them. All-day events
     never clash; someone given an event isn't also named in it.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clashes, clashKey, whose } from '../shared/clashes.ts';

const people = [
  { id: 'mom', name: 'Mom' },
  { id: 'ivy', name: 'Ivy' },
  { id: 'al', name: 'Al' }
];
const ev = (title: string, hm: string | null, minutes: number | null, extra = {}) => ({
  title,
  start: '2027-03-09',
  end: '2027-03-09',
  allDay: !hm,
  hm,
  minutes,
  cal: 'a',
  uid: title,
  ...extra
});

test('whose it is: given to someone, else the people named in it (whole words)', () => {
  const takers = { 'a|Swim|': { who: 'mom', by: null, at: 1 } };
  assert.deepEqual(whose(ev('Swim', '16:00', 60), takers, people), ['mom']);
  assert.deepEqual(whose(ev('Ivy dentist', '16:00', 60), {}, people), ['ivy']);
  assert.deepEqual(whose(ev('Pick up Ivy and Al', '16:00', 60), {}, people), ['ivy', 'al']);
  assert.deepEqual(whose(ev('Alarm check', '16:00', 60), {}, people), [], '"Al" is a word of its own');
});

test('two timed events at once for one person clash; all-day, back to back, or two people don’t', () => {
  const takers = { 'a|Swim|': { who: 'ivy', by: null, at: 1 } };
  const list = [
    ev('Swim', '16:00', 60), // Ivy's (given)
    ev('Ivy piano', '16:30', 30), // Ivy's, at the same time
    ev('Ivy art', '17:30', 30), // after
    ev('Mom call', '16:15', 30), // someone else's
    ev('Ivy field trip', null, null) // all day
  ];
  assert.deepEqual([...clashes(list, takers, people)].sort(), [clashKey(list[0]), clashKey(list[1])].sort());
  // back to back isn't a clash
  assert.equal(clashes([ev('Ivy a', '16:00', 30), ev('Ivy b', '16:30', 30)], {}, people).size, 0);
});
