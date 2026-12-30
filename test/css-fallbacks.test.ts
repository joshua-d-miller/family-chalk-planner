/*
===============================================================================
 Family Chalk Planner | Tests | css-fallbacks.test.ts
===============================================================================
 Version:   1.6.3
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-13
 Updated:   2026-12-30

 Purpose:
     Older browsers (Android 8 wall displays, Silk on an Echo Show) don't
     know the dvh unit and drop the whole declaration, so a pop-up grew past
     the screen and couldn't be scrolled. Every dvh line must have a plain
     vh line for the same property just before it.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.6.3     2026-12-30   bear      New file.
                        claude
===============================================================================
*/

import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? cssFiles(p) : p.endsWith('.css') ? [p] : [];
  });

test('every dvh declaration has a vh fallback before it', () => {
  const missing: string[] = [];
  for (const file of cssFiles('web/src')) {
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (!/dvh\b/.test(line) || !line.includes(':')) return;
      const prop = line.split(':')[0].trim();
      const want = line.replace(/dvh\b/g, 'vh').trim();
      if (lines[i - 1]?.trim() !== want) missing.push(`${file}:${i + 1} ${prop}`);
    });
  }
  assert.deepEqual(missing, []);
});
