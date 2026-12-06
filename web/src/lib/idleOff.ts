/*
===============================================================================
 Family Chalk Planner | Screens | Helpers | idleOff.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     When nobody's around: each screen's choice of turning its display off
     after some quiet minutes (no motion, no touch), any time, except in the
     overnight hours, or only in them. Kept on the board for each screen
     (server/favorites.ts: /api/idleoff); the board decides and shows it
     (web/src/board/Board.tsx), and motion wakes it (lib/motion.ts).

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

import { post } from './api.ts';
import { tellThisScreen, useLive } from './live.ts';

// after: quiet minutes; when: any time, 'day' (except the overnight hours) or 'night' (only them)
export type IdleOff = { after: 5 | 15 | 30 | 60; when: 'any' | 'day' | 'night' };
export const IDLE_AFTER = [5, 15, 30, 60] as const;

// ------------------------------ //
// | Whether it's off right now | //
// ------------------------------ //
// night: the board's overnight hours now; hours: it has some set (none:    //
// "only overnight" never turns off); last: the last motion or touch       //
export function idleNow(s: {
  set: IdleOff | null;
  night: boolean;
  hours: boolean;
  last: number;
  now: number;
  busy: boolean;
}): boolean {
  if (!s.set || s.busy) return false;
  if (s.set.when === 'night' && (!s.hours || !s.night)) return false;
  if (s.set.when === 'day' && s.night) return false;
  return s.now - s.last >= s.set.after * 60e3;
}

// how long a wake at night shows the calendar (a tap's 5 minutes when it never turns off)
export const wakeMinutes = (set: IdleOff | null) => (set ? set.after : 5);

export const useIdleOff = () => useLive<{ mine: IdleOff | null }>('api/idleoff', ['idleoff']);
export async function setIdleOff(value: IdleOff | null) {
  await post('api/idleoff', { value });
  tellThisScreen('idleoff');
}
