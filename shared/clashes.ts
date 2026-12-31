/*
===============================================================================
 Family Chalk Planner | Shared | clashes.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     ⚠️ Clashes: one person with two timed events at once. An event is a
     person's when it's given to them (🙋 who's taking what), else when
     their name is in it ("Ivy dentist"). Only events with a time, on one
     day; all-day events never clash. Shown on the day and in the
     rundowns, never as a pop-up.

 Used by:
     web/src/board/Board.tsx, web/src/pages/Rundown.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import { takerOf } from './taking.ts';
import type { Keyed } from './taking.ts';

export type ClashEvent = Keyed & {
  title: string;
  start: string;
  end: string;
  allDay?: boolean;
  hm?: string | null; // 'HH:MM'
  minutes?: number | null;
};
// an event, the same wherever a screen has a copy of it
export const clashKey = (e: ClashEvent) => [e.cal || '', e.uid || '', e.title, e.start, e.hm || ''].join('|');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// whose it is: the one it's given to, else everyone on the family list named in it (as a word of its own)
export function whose(
  e: ClashEvent,
  takers: Record<string, { who: string }>,
  people: { id: string; name: string }[]
): string[] {
  const given = takerOf(takers, e);
  if (given) return [given];
  return people
    .filter(p => p.name && new RegExp(`(^|[^\\p{L}\\p{N}])${esc(p.name)}($|[^\\p{L}\\p{N}])`, 'iu').test(e.title))
    .map(p => p.id);
}

// the events that clash (their keys): a person's two timed ones on the same day that overlap (back to back is fine)
export function clashes(
  events: ClashEvent[],
  takers: Record<string, { who: string }>,
  people: { id: string; name: string }[]
): Set<string> {
  const out = new Set<string>(); // their clashKey()s
  const timed = events
    .filter(e => !e.allDay && e.hm && e.start === e.end)
    .map(e => {
      const from = +e.hm!.slice(0, 2) * 60 + +e.hm!.slice(3, 5);
      return { e, from, to: from + Math.max(1, e.minutes || 0), who: whose(e, takers, people) };
    })
    .filter(x => x.who.length);
  for (let i = 0; i < timed.length; i++)
    for (let j = i + 1; j < timed.length; j++) {
      const a = timed[i],
        b = timed[j];
      if (a.e.start === b.e.start && a.from < b.to && b.from < a.to && a.who.some(w => b.who.includes(w))) {
        out.add(clashKey(a.e));
        out.add(clashKey(b.e));
      }
    }
  return out;
}
