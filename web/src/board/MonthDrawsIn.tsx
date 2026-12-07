/*
===============================================================================
 Family Chalk Planner | Screens | Board | MonthDrawsIn.tsx
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     The month drawing itself in: the grid's lines traced in chalk over the
     board, the line under the weekdays first, then the rows, then the
     columns, each a little uneven, as a hand draws them. The month's name
     and the days come in under it (board.css: .slate.monthin). About 3
     seconds; a tap skips it. The real grid is never moved: this is a layer
     over it, measured from it, and gone when it's done.

 Used by:
     web/src/board/Board.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import { useLayoutEffect, useEffect, useState } from 'react';
import { seeded } from '../lib/chalk.ts';

export const MONTH_IN_MS = 3000;
type Line = { d: string; delay: number };

// the grid's lines, in board pixels over the slate (the board may be scaled on this screen)
function measure(slate: HTMLElement, seed: number): Line[] {
  const grid = slate.querySelector<HTMLElement>('#grid');
  const weeks = [...slate.querySelectorAll<HTMLElement>('#grid .week')];
  if (!grid || !weeks.length) return [];
  const s = slate.getBoundingClientRect();
  const k = s.width / slate.offsetWidth || 1;
  const at = (r: DOMRect) => ({
    x1: (r.left - s.left) / k,
    y1: (r.top - s.top) / k,
    x2: (r.right - s.left) / k,
    y2: (r.bottom - s.top) / k
  });
  const g = at(grid.getBoundingClientRect());
  const rnd = seeded(seed);
  // a chalk line: from one end to the other, bowed a pixel or two in the middle
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    const w = (rnd() - 0.5) * 3;
    const [mx, my] = [(x1 + x2) / 2 + (y1 === y2 ? 0 : w), (y1 + y2) / 2 + (y1 === y2 ? w : 0)];
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };
  const rows = [g.y1, ...weeks.map(w => at(w.getBoundingClientRect()).y2)];
  const days = [...weeks[0].querySelectorAll<HTMLElement>('.day')].map(d => at(d.getBoundingClientRect()).x2);
  const cols = [g.x1, ...days];
  // rows from 0 to 0.9 s, then the columns to 1.8 s (each takes 0.45 s: board.css)
  return [
    ...rows.map((y, i) => ({ d: line(g.x1, y, g.x2, y), delay: (i / Math.max(1, rows.length - 1)) * 900 })),
    ...cols.map((x, i) => ({ d: line(x, g.y1, x, g.y2), delay: 900 + (i / Math.max(1, cols.length - 1)) * 900 }))
  ];
}

// color: the grid's own (a hand-drawn grid: its chalk), else what the grid's lines are drawn in on this board
export function MonthDrawsIn({ color, seed, onDone }: { color?: string; seed: number; onDone: () => void }) {
  const [lines, setLines] = useState<{ w: number; h: number; ink: string; list: Line[] } | null>(null);
  useLayoutEffect(() => {
    const slate = document.getElementById('slate');
    const grid = slate?.querySelector<HTMLElement>('#grid');
    if (!slate || !grid) return onDone();
    // the color the grid's own lines are drawn in here (.monthin hides them, so read without it)
    const on = slate.classList.contains('monthin');
    slate.classList.remove('monthin');
    const ink = color || getComputedStyle(grid).borderTopColor;
    if (on) slate.classList.add('monthin');
    setLines({ w: slate.offsetWidth, h: slate.offsetHeight, ink, list: measure(slate, seed) });
  }, [color, seed, onDone]);
  useEffect(() => {
    const t = setTimeout(onDone, MONTH_IN_MS);
    return () => clearTimeout(t);
  }, [onDone]);
  if (!lines) return null;
  return (
    <>
      <svg className="monthin" viewBox={`0 0 ${lines.w} ${lines.h}`} aria-hidden="true">
        {lines.list.map((l, i) => (
          <path key={i} d={l.d} stroke={lines.ink} pathLength={1} style={{ animationDelay: l.delay + 'ms' }} />
        ))}
      </svg>
      {/* a tap skips it, and opens nothing */}
      <button
        type="button"
        className="monthskip"
        aria-label="Skip"
        onClick={e => {
          e.stopPropagation();
          onDone();
        }}
      />
    </>
  );
}
