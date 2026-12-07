/*
===============================================================================
 Family Chalk Planner | Tests | idleOff.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     When a screen turns off with nobody around (web/src/lib/idleOff.ts):
     after the chosen minutes, any time, except overnight or only overnight;
     never while someone is using it, never with no overnight hours set.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { idleNow, wakeMinutes } from '../web/src/lib/idleOff.ts';

const M = 60e3;
const base = { night: false, hours: true, last: 0, busy: false };

test('never set: never off', () => assert.equal(idleNow({ ...base, set: null, now: 999 * M }), false));

test('any: off after the minutes, not before, day or night', () => {
  const set = { after: 15, when: 'any' } as const;
  assert.equal(idleNow({ ...base, set, now: 15 * M - 1 }), false);
  assert.equal(idleNow({ ...base, set, now: 15 * M }), true);
  assert.equal(idleNow({ ...base, set, night: true, now: 15 * M }), true);
});

test('someone using it: never off', () =>
  assert.equal(idleNow({ ...base, busy: true, set: { after: 5, when: 'any' }, now: 60 * M }), false));

test('except overnight: not in the overnight hours', () => {
  const set = { after: 5, when: 'day' } as const;
  assert.equal(idleNow({ ...base, set, night: true, now: 60 * M }), false);
  assert.equal(idleNow({ ...base, set, night: false, now: 60 * M }), true);
});

test('only overnight: only in the overnight hours, and never with none set', () => {
  const set = { after: 5, when: 'night' } as const;
  assert.equal(idleNow({ ...base, set, night: false, now: 60 * M }), false);
  assert.equal(idleNow({ ...base, set, night: true, now: 60 * M }), true);
  assert.equal(idleNow({ ...base, set, night: true, hours: false, now: 60 * M }), false);
});

test('how long a wake lasts', () => {
  assert.equal(wakeMinutes(null), 5);
  assert.equal(wakeMinutes({ after: 30, when: 'any' }), 30);
});
