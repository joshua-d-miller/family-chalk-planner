/*
===============================================================================
 Family Chalk Planner | Screens | Lib | decorate.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🎀 The board decorates itself (off unless turned on in 🎨 Board
     style): the week before a holiday with a ready-made border of its own,
     that border and a few of its pictures go up, and come down the day
     after. Birthdays too, if picked. A holiday with no border of its own
     (the borders are US holidays) is skipped, never decorated with
     something else. Its holidays are the board's, the family's hidden
     ones already left out (server/holidays.ts).

     What it puts up is the board's, never the family's: it isn't in
     their drawings or stamps, and it's never saved over them. A border
     the family set themselves always wins (web/src/board/Board.tsx).

 Used by:
     web/src/board/Board.tsx, web/src/board/Month.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import { PRESETS } from '../../../shared/borders.ts';

export interface DecorSetting {
  on: boolean;
  birthdays: boolean;
  down: string[]; // the ones taken down (a holiday's key)
}
export interface Decor {
  key: string; // its name and day: taken down, it stays down (only that one)
  title: string;
  date: string;
  border: { items: string[]; color: string; size: 's' | 'm' | 'l' };
  pictures: string[]; // a few of its pack's, on its day
}
type Ev = { title: string; start: string; holiday?: boolean };

// the holidays that have a border: [their name, the border, three of their pictures]
const HOLIDAYS: [RegExp, string, string[]][] = [
  [/^New Year['’]s Day$/, '🎆 Fireworks', ['fireworks', 'party-popper', 'sparkles']],
  [/^Valentine['’]s Day$/, '💕 Valentine’s', ['red-heart', 'pink-heart', 'love-letter']],
  [/^St\.? Patrick['’]s Day$/, '☘️ St. Patrick’s', ['shamrock', 'four-leaf-clover', 'rainbow']],
  [/^Easter$/, '🐣 Easter', ['rabbit-face', 'egg', 'hatching-chick']],
  [/^(Independence Day|Canada Day|Bonfire Night)$/, '🎆 Fireworks', ['fireworks', 'sparkles', 'star']],
  [/^Halloween$/, '🎃 Halloween', ['jack-o-lantern', 'ghost', 'gi-bat']],
  [/^Thanksgiving$/, '🦃 Thanksgiving', ['turkey', 'gi-pumpkin', 'maple-leaf']],
  [/^Christmas( Day)?$/, '🎄 Christmas', ['christmas-tree', 'wrapped-gift', 'snowman']]
];
const BIRTHDAY: [string, string[]] = ['🎂 Birthday', ['birthday-cake', 'balloon', 'party-popper']];
export const isBirthday = (t: string) => /birthday|bday|cumpleaños|🎂/i.test(t);

const border = (name: string) => {
  const p = PRESETS.find(x => x[0] === name)!;
  return { items: p[1].split(' '), color: p[2], size: 'm' as const };
};
const weekOn = (d: string) => new Date(Date.parse(d + 'T12:00:00Z') + 7 * 864e5).toISOString().slice(0, 10);

// what's up today, if anything: the nearest one from today to a week ahead
export function upNow(today: string, events: Ev[], s: DecorSetting): Decor | null {
  if (!s.on) return null;
  const until = weekOn(today);
  let best: Decor | null = null;
  for (const e of events) {
    if (e.start < today || e.start > until || (best && e.start >= best.date)) continue;
    const h = e.holiday ? HOLIDAYS.find(([re]) => re.test(e.title)) : null;
    const use = h ? [h[1], h[2]] : s.birthdays && !e.holiday && isBirthday(e.title) ? BIRTHDAY : null;
    if (!use) continue;
    const key = `${e.title}|${e.start}`;
    if (s.down.includes(key)) continue;
    best = { key, title: e.title, date: e.start, border: border(use[0] as string), pictures: use[1] as string[] };
  }
  return best;
}
