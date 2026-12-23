/*
===============================================================================
 Family Chalk Planner | Shared | taking.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🙋 Who's taking an event: its key on the board (its calendar, its UID
     and, for a repeating one, that one's own date), the key for every time
     it comes round, and who's taking a given one. Kept on the board
     (server/taking.ts), never written into the event. Shared by the
     server and the screens.

 Used by:
     server/taking.ts, web/src (the board, the event card, the rundown)
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

export interface Keyed {
  uid?: string;
  occ?: string; // a repeating one's own date
  cal?: string; // another calendar's name (none: the main one)
}
export interface Taker {
  who: string; // a person's id; '' = nobody, just this one (of a repeating event someone takes every time)
  by: string | null; // who gave it (a person's id), if they said who they are
  at: number;
}

// A key is `calendar|uid|date`: the date only for a repeating one; `*` for every time it comes round
export const KEY = /^[^|]{0,200}\|[^|]{1,300}\|(\d{4}-\d{2}-\d{2}|\*)?$/;
export const eventKey = (e: Keyed) => (e.uid ? `${e.cal || ''}|${e.uid}|${e.occ || ''}` : null);
export const seriesKey = (e: Keyed) => (e.uid ? `${e.cal || ''}|${e.uid}|*` : null);

// this one's own wins over every time
export function takerOf(takers: Record<string, { who: string }>, e: Keyed): string | null {
  const own = takers[eventKey(e) || ''];
  if (own) return own.who || null;
  return (e.occ && takers[seriesKey(e) || '']?.who) || null;
}
