/*
===============================================================================
 Family Chalk Planner | Tests | clip.test.ts
===============================================================================
 Version:   1.5.2
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     A picture's address (web/src/board/clip.ts): a Game Icons drawing
     takes its color as six hex digits, and nothing else a color field
     could hold reaches the address; a doodle's or sticker's color on a
     light board too (hex6).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.2     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { clipPath, hex6 } from '../web/src/board/clip.ts';

test('a Game Icons drawing takes its color as six hex digits', () => {
  assert.equal(clipPath('gi-cat', '#5A5A55'), '/api/clip/gi-cat--5a5a55.svg');
  assert.equal(clipPath('gi-cat', '#00000a'), '/api/clip/gi-cat--00000a.svg');
  assert.equal(clipPath('gi-cat', '#EDEAE0'), '/api/clip/gi-cat.svg', 'white chalk is the drawing as it is');
  assert.equal(clipPath('fl-cat', '#123456'), '/api/clip/fl-cat.svg', 'only Game Icons take a color');
});

test('anything else in a color reaches nothing', () => {
  for (const c of ['"><img src=x onerror=alert(1)>', '#12345', '#1234567', 'red', 'javascript:alert(1)'])
    assert.equal(clipPath('gi-cat', c), '/api/clip/gi-cat.svg');
});

test("a light board's chalk color goes into a doodle's address the same way", () => {
  assert.equal(hex6('#5a5a55'), '--5a5a55');
  assert.equal(hex6('#5a5a55"><b>'), '');
});
