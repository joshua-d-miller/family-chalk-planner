/*
===============================================================================
 Family Chalk Planner | Tests | schoolDays.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🎒 The next school days for packed lunches (web/src/lib/schoolDays.ts):
     weekends, the holidays schools close for, and the days the school
     menu leaves out or says "no school" are skipped; Valentine's Day and
     a month with no menu yet are not.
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
import { dayOff, schoolDays } from '../web/src/lib/schoolDays.ts';

const hol = [
  { title: 'Christmas Eve', date: '2026-12-24' },
  { title: 'Christmas', date: '2026-12-25' },
  { title: "New Year's Day", date: '2027-01-01' },
  { title: "Valentine's Day", date: '2027-02-15' } // (not a day off, wherever it falls)
];
const day = (date: string, entrees: string[] = ['Pizza']) => ({ date, entrees, box: [] });

test('weekends and the holidays schools close for are skipped', () => {
  assert.deepEqual(schoolDays('2026-12-24', dayOff(hol, [])), [
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-04'
  ]);
  assert.equal(dayOff(hol, [])('2027-02-15'), false);
});

test('the menu: a day it leaves out in a month it covers, or one it says is no school', () => {
  const menu = [day('2027-03-01'), day('2027-03-02', ['No School - Teacher Day']), day('2027-03-04')];
  const off = dayOff([], menu);
  assert.equal(off('2027-03-01'), false);
  assert.equal(off('2027-03-02'), true, 'no school');
  assert.equal(off('2027-03-03'), true, 'not on the menu');
  assert.equal(off('2027-04-01'), false, 'April has no menu yet');
});
