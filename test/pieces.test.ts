/*
===============================================================================
 Family Chalk Planner | Tests | pieces.test.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     🗂️ From past months: a month's art split into the pieces the list
     shows, and the order the months come in (last year's same month
     first).
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

import test from 'node:test';
import assert from 'node:assert';
import { pastOrder, piecesOf } from '../web/src/board/draw/pieces.ts';

test('a month’s art in pieces: a picture’s parts together, each word, all the loose lines', () => {
  const line = (id: number, g?: string) => ({ id, c: '#EDEAE0', w: 4, p: [0, 0, 10, 10], ...(g ? { g } : {}) });
  const items = [
    line(1),
    line(2, 'pumpkin'),
    { id: 3, k: 't', s: 'Happy Halloween everybody!', x: 10, y: 10 },
    line(4),
    line(5, 'pumpkin'),
    { id: 6, k: 'c', n: 'ghost', x: 50, y: 50 },
    line(7)
  ];
  const ps = piecesOf(items);
  assert.deepEqual(
    ps.map(p => [p.key, p.items.map(i => i.id)]),
    [
      ['lines', [1, 4, 7]],
      ['g:pumpkin', [2, 5]],
      ['id:3', [3]],
      ['id:6', [6]]
    ]
  );
  assert.deepEqual(
    ps.map(p => p.label),
    ['✏️ 3 lines', '🖼️ Picture', '🔤 Happy Halloween ever…', '🖼️ Picture']
  );
});

test('the months: last year’s same month first, then newest first, never this one', () => {
  const months = ['2025-09', '2025-10', '2026-11', '2024-10', '2026-10'].map(ym => ({ ym }));
  assert.deepEqual(pastOrder(months, '2026-10'), ['2025-10', '2026-11', '2025-09', '2024-10']);
  assert.deepEqual(pastOrder(months, '2027-03'), ['2026-11', '2026-10', '2025-10', '2025-09', '2024-10']);
});
