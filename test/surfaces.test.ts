/*
===============================================================================
 Family Chalk Planner | Tests | surfaces.test.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-24
 Updated:   2026-12-24

 Purpose:
     The board's surfaces are painted ahead of time (web/surfaces/
     build.ts): every picture a screen can ask for is there (each
     surface, a chalkboard at each wear, each season light and dark; 2x
     and 3x), so a new surface or season isn't left without one.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-24   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { SEASONS, SURFACES } from '../web/src/lib/surface.ts';

const DIR = path.join(import.meta.dirname, '../web/surfaces');

test('every surface, its wear and every season has its picture (npm run build:surfaces)', () => {
  const one = SURFACES.flatMap(sf => ['base-' + sf.id, ...(sf.dust ? [1, 2].map(w => `base-${sf.id}-wear${w}`) : [])]);
  for (const kind of Object.keys(SEASONS)) one.push(`season-${kind}-light`, `season-${kind}-dark`);
  const want = one.flatMap(n => [n, n + '@3x']); // (2x, and 3x for a 4K wall)
  const missing = want.filter(n => !fs.existsSync(path.join(DIR, n + '.webp')));
  assert.deepEqual(missing, [], 'run npm run build:surfaces, and commit the pictures');
});
