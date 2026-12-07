/*
===============================================================================
 Family Chalk Planner | Tests | motion-frames.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     The screen's camera comparing two small frames (web/src/lib/motion.ts):
     how much of the picture changed, ignoring small flickers.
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
import { changed, MOVED } from '../web/src/lib/motion.ts';

// four pixels, RGBA, all one grey
const frame = (g: number[]) => new Uint8ClampedArray(g.flatMap(v => [v, v, v, 255]));

test('the same picture: nothing changed', () =>
  assert.equal(changed(frame([10, 20, 30, 40]), frame([10, 20, 30, 40])), 0));
test('one pixel of four changed a lot: a quarter', () =>
  assert.equal(changed(frame([10, 20, 30, 40]), frame([110, 20, 30, 40])), 0.25));
test('a small flicker is ignored', () => assert.equal(changed(frame([10, 20, 30, 40]), frame([30, 20, 30, 40])), 0));
test('someone moving is more than MOVED', () => assert.ok(0.25 > MOVED && MOVED > 0));

test('Fully saying its screen came on: someone, unless the board just turned it on', async () => {
  const { screenOnIsMotion } = await import('../web/src/lib/motion.ts');
  assert.equal(screenOnIsMotion(10_000, 0), true);
  assert.equal(screenOnIsMotion(10_000, 9_000), false); // the board turned it on a second ago
  assert.equal(screenOnIsMotion(10_000, 6_000), true);
});
