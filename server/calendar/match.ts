/*
===============================================================================
 Family Chalk Planner | Server | Calendar | match.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     Which of Home Assistant's calendars is the same as one the board
     already reads, for a board connected to Home Assistant after the fact
     (admin console → ⚙️ Board → "Home Assistant has these calendars too").
     Matched by their events, since the same Google or iCloud calendar has
     another name in Home Assistant: a pair needs at least half of the
     board calendar's events (same title, day and time). A calendar with
     no events to compare pairs by its name. Each Home Assistant calendar
     is used once, the board's calendars taking theirs in order.
     pairsWithHa(): the board's calendars (its main one and the others on
     the same account, never calendar links) against Home Assistant's,
     over this month and next.

 Used by:
     server/settings-routes.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0    2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import type { HomeAssistant, HaEvent } from '../homeassistant.ts';

export interface MatchCal {
  id: string;
  name: string;
  events: { title: string; start: string; hm: string | null }[];
}

const key = (e: MatchCal['events'][number]) => `${e.title.trim().toLowerCase()}|${e.start}|${e.hm || ''}`;
const plain = (s: string) => s.replace(/\s+/g, '').toLowerCase();

export function matchCalendars(board: MatchCal[], ha: MatchCal[]): { board: string; ha: string | null }[] {
  const used = new Set<string>();
  return board.map(b => {
    const mine = new Set(b.events.map(key));
    let best: string | null = null,
      most = 0;
    for (const h of ha) {
      if (used.has(h.id)) continue;
      const shared = mine.size ? new Set(h.events.map(key).filter(k => mine.has(k))).size : 0;
      if (mine.size ? shared > most && shared * 2 >= mine.size : plain(h.name) === plain(b.name) && !best) {
        best = h.id;
        most = shared;
      }
    }
    if (best) used.add(best);
    return { board: b.id, ha: best };
  });
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------------------ //
// | The board's calendars and Home Assistant's | //
// ------------------------------------------ //
// shortcut: Home Assistant's times are read as written (its own time zone), //
// which is the board's in a home; a board set to another zone pairs by      //
// all-day events and names only.                                            //
const fromHa = (e: HaEvent) =>
  e.start.dateTime
    ? { title: e.summary, start: e.start.dateTime.slice(0, 10), hm: e.start.dateTime.slice(11, 16) }
    : { title: e.summary, start: e.start.date || '', hm: null };

export async function pairsWithHa({
  ha,
  eventsForMonth,
  months,
  main,
  others
}: {
  ha: HomeAssistant;
  eventsForMonth: (ym: string) => Promise<{ title: string; start: string; hm: string | null; cal?: string }[]>;
  months: [string, string]; // this month and next, 'YYYY-MM'
  main: string; // the board's main calendar's name
  others: string[]; // the other calendars on its account, by name
}) {
  const events = (await Promise.all(months.map(eventsForMonth))).flat();
  const board: MatchCal[] = [
    { id: 'main', name: main, events: events.filter(e => !e.cal) },
    ...others.map(n => ({ id: 'cal:' + n, name: n, events: events.filter(e => e.cal === n) }))
  ];
  const [y, m] = months[1].split('-').map(Number);
  const from = new Date(months[0] + '-01T00:00:00Z'),
    to = new Date(Date.UTC(y, m, 1));
  const cals = await ha.calendars();
  const theirs = await Promise.all(
    cals.map(async c => ({ id: c.id, name: c.name, events: (await ha.events(c.id, from, to)).map(fromHa) }))
  );
  return matchCalendars(board, theirs).map(p => ({
    ...p,
    name: board.find(b => b.id === p.board)!.name,
    haName: cals.find(c => c.id === p.ha)?.name ?? null
  }));
}
