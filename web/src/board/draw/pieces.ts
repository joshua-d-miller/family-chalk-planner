/*
===============================================================================
 Family Chalk Planner | Screens | Drawing | pieces.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-05
 Updated:   2026-12-05

 Purpose:
     🗂️ From past months: a month's art in the pieces its list shows (a
     picture's parts together, each word or picture, and all the loose
     lines as one), and the order the months come in: last year's same
     month first, then the rest newest first.

 Used by:
     web/src/board/draw/PastMonths.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0    2026-12-05   joshua    New file.
                        claude
===============================================================================
*/

// (what's read of an item: its own type here, so the tests load this without the board's React files)
type Item = { id: number; g?: unknown; k?: unknown; s?: unknown };
export type Piece<T extends Item = Item> = { key: string; label: string; items: T[] };

// the piece an item belongs to
export const pieceKey = (it: Item) => (it.g ? 'g:' + it.g : it.k ? 'id:' + it.id : 'lines');

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------- //
// | A month, in pieces | //
// ---------------------- //
// In the order each was first drawn.                                       //
export function piecesOf<T extends Item>(items: T[]): Piece<T>[] {
  const by = new Map<string, T[]>();
  for (const it of items) {
    const k = pieceKey(it);
    by.set(k, [...(by.get(k) || []), it]);
  }
  return [...by].map(([key, list]) => {
    const one = list[0];
    const words = String(one.s || '').replace(/\s+/g, ' ');
    const label =
      key === 'lines'
        ? `✏️ ${list.length} lines`
        : !one.g && one.k === 't'
          ? '🔤 ' + (words.length > 20 ? words.slice(0, 20) + '…' : words)
          : '🖼️ Picture';
    return { key, label, items: list };
  });
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------- //
// | The months' order | //
// -------------------- //
export function pastOrder(months: { ym: string }[], now: string): string[] {
  const lastYear = String(Number(now.slice(0, 4)) - 1) + now.slice(4);
  const rest = months
    .map(m => m.ym)
    .filter(ym => ym !== now && ym !== lastYear)
    .sort()
    .reverse();
  return months.some(m => m.ym === lastYear) ? [lastYear, ...rest] : rest;
}
