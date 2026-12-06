/*
===============================================================================
 Family Chalk Planner | Screens | Helpers | monthDrawsIn.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     When the month draws itself in: a new month, on this screen's first
     tap or its wake from overnight (never at midnight to an empty room),
     once per screen. The month this screen last drew in is kept in the
     screen's own storage. Each screen's switch, and the board's default,
     come from the board (server/favorites.ts: /api/monthin).

 Used by:
     web/src/board/Board.tsx
     web/src/pages/Settings.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import { useCallback, useEffect, useState } from 'react';
import { post } from './api.ts';
import { tellThisScreen, useLive } from './live.ts';

export type Moment = {
  ym: string; // the month shown
  today: string; // this month
  last: string | null; // the month this screen last drew in (null: never)
  on: boolean; // this screen's switch, or the board's default
  awake: boolean; // not dark, dimmed or on the slideshow
  busy: boolean; // someone editing or drawing
  still: boolean; // reduce motion, a slow wall, or no storage to remember it in
  week?: boolean; // a week view: it waits for the month to be shown
  nudged: boolean; // a tap on this screen, or its wake, since the month began
};

// ------------------------- //
// | Whether it plays now | //
// ------------------------- //
// play: now; ask: a new month is due, and the first tap starts it (that   //
// tap opens nothing); remember: this month, quietly, without playing;     //
// wait: nothing yet                                                       //
export function decide(m: Moment): 'play' | 'ask' | 'remember' | 'wait' {
  // (not yet known, another month or a week shown, or already drawn in: the month isn't used up)
  if (!m.today || m.ym !== m.today || m.week || m.last === m.today) return 'wait';
  if (m.last === null || !m.on || m.still) return 'remember';
  if (!m.awake || m.busy) return 'wait';
  return m.nudged ? 'play' : 'ask';
}

const KEY = 'chalkMonthIn';
const read = (): string | null | undefined => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return undefined; // (private browsing: it never plays)
  }
};
const write = (ym: string) => {
  try {
    localStorage.setItem(KEY, ym);
  } catch {
    /* nowhere to remember it */
  }
};

export const useMonthIn = () => useLive<{ mine: boolean | null; board: boolean }>('api/monthin', ['monthin']);
export async function setMonthIn(value: boolean | null) {
  await post('api/monthin', { value });
  tellThisScreen('monthin');
}

// --------------------------- //
// | On the board, as it goes | //
// --------------------------- //
// nudge(): the first tap's layer, or the screen waking; done(): it's over //
// (or a tap skipped it)                                                   //
export function useMonthDrawsIn(m: Omit<Moment, 'last' | 'on' | 'nudged'>) {
  const set = useMonthIn().data;
  const [last, setLast] = useState(read);
  const [nudged, setNudged] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => setNudged(false), [m.today]); // a tap last month isn't this month's
  const on = set ? (set.mine ?? set.board) : null;
  const now =
    on === null
      ? 'wait' // (until the board says whether it's on)
      : decide({ ...m, last: last ?? null, on, still: m.still || last === undefined, nudged });
  useEffect(() => {
    if (now === 'remember' && last !== undefined) {
      write(m.today);
      setLast(m.today);
    }
    if (now === 'play') setPlaying(true);
  }, [now, last, m.today]);
  const done = useCallback(() => {
    write(m.today);
    setLast(m.today);
    setPlaying(false);
  }, [m.today]);
  const nudge = useCallback(() => setNudged(true), []);
  return { playing, asking: now === 'ask' && !playing, nudge, done };
}
