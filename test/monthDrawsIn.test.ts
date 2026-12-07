/*
===============================================================================
 Family Chalk Planner | Tests | monthDrawsIn.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     When the month draws itself in (web/src/lib/monthDrawsIn.ts): a new
     month, on this screen's first tap or wake; never at midnight to an
     empty room, never twice, and quietly remembered when it mustn't move.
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
import { decide, type Moment } from '../web/src/lib/monthDrawsIn.ts';

// December, last drawn in in November, on and awake, nobody busy, not yet tapped
const m = (o: Partial<Moment> = {}): Moment => ({
  ym: '2026-12',
  today: '2026-12',
  last: '2026-11',
  on: true,
  awake: true,
  busy: false,
  still: false,
  nudged: false,
  ...o
});

test('a new month waits for the first tap or wake, then plays', () => {
  assert.equal(decide(m()), 'ask');
  assert.equal(decide(m({ nudged: true })), 'play');
});

test('once a month: the month already drawn in does nothing', () => {
  assert.equal(decide(m({ last: '2026-12' })), 'wait');
  assert.equal(decide(m({ last: '2026-12', nudged: true })), 'wait');
});

test('a screen that has never drawn one in remembers this month quietly', () => {
  assert.equal(decide(m({ last: null })), 'remember');
  assert.equal(decide(m({ last: null, nudged: true })), 'remember');
});

test('switched off, reduce motion, a slow wall or a week view: remembered, never played', () => {
  assert.equal(decide(m({ on: false, nudged: true })), 'remember');
  assert.equal(decide(m({ still: true, nudged: true })), 'remember');
});

test('paging to another month never uses it up', () => {
  assert.equal(decide(m({ ym: '2027-01', nudged: true })), 'wait');
  assert.equal(decide(m({ ym: '2026-11', nudged: true })), 'wait');
});

test('asleep, or someone busy editing: it waits', () => {
  assert.equal(decide(m({ awake: false, nudged: true })), 'wait');
  assert.equal(decide(m({ busy: true, nudged: true })), 'wait');
  assert.equal(decide(m({ busy: true })), 'wait', 'no tap layer over an editor');
});

test('the month turning on a screen that’s on: never at midnight, only at a tap or a wake', () => {
  // November drawn in this morning, the screen left on; midnight: December
  assert.equal(decide(m({ last: '2026-11', today: '2026-11', ym: '2026-11' })), 'wait');
  assert.equal(decide(m({ last: '2026-11', today: '2026-12', ym: '2026-12' })), 'ask');
});

test('before the board says which month it is, nothing (never a blank month remembered)', () => {
  assert.equal(decide(m({ ym: '', today: '', last: null })), 'wait');
  assert.equal(decide(m({ ym: '', today: '', nudged: true })), 'wait');
});

test('a week view waits: the month draws in when the calendar is next shown', () => {
  assert.equal(decide(m({ week: true, nudged: true })), 'wait');
  assert.equal(decide(m({ week: true, last: null })), 'wait');
});
