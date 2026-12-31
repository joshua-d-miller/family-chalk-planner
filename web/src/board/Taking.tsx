/*
===============================================================================
 Family Chalk Planner | Screens | Board | Taking.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🙋 Who's taking what, on the screens: who's taking each event (kept on
     the board, server/taking.ts), the little face of whoever it is on the
     event (in their color; the event keeps its own), and the way to the
     sheet that gives it out (TakeSheet.tsx). ⚠️ marks a person's two
     events at once (shared/clashes.ts). Signed-in
     grown-ups and family screens may give events out; the wall and a
     kid's tablet may not.

 Used by:
     web/src/board/Board.tsx, Month.tsx, MinimalPanel.tsx, Alerts.tsx,
     EventEditor.tsx, TakeSheet.tsx; web/src/pages/Outlook.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import { clashes, clashKey } from '../../../shared/clashes.ts';
import type { ClashEvent } from '../../../shared/clashes.ts';
import { lazy, Suspense } from 'react';
import { colorOf } from '../../../shared/chores.ts';
import type { ChoresView, Person } from '../../../shared/chores.ts';
import { takerOf } from '../../../shared/taking.ts';
import type { Keyed, Taker } from '../../../shared/taking.ts';
import { useLive } from '../lib/live.ts';
import { RANK, kidOf, useWho } from '../lib/who.ts';
import type { TakeProps } from './TakeSheet.tsx';
import './taking.css';

export type TakingView = { takers: Record<string, Taker>; me: string | null };
export type Face = Person & { color: string };

export function useTaking() {
  const live = useLive<TakingView>('api/taking', ['taking', 'chores']);
  const people = useLive<ChoresView>('api/chores', ['chores']).data?.people || [];
  const w = useWho().data;
  const takers = live.data?.takers || {};
  const face = (id: string | null): Face | null => {
    const p = id ? people.find(x => x.id === id) : null;
    return p ? { ...p, color: colorOf(people, p.id) || '#e8a35c' } : null;
  };
  return {
    takers,
    me: live.data?.me || null,
    people,
    faceOf: (e: Keyed) => face(takerOf(takers, e)),
    // ⚠️ the ones among these that clash (one person, two at once: shared/clashes.ts)
    clashIn: (events: ClashEvent[]) => {
      const keys = clashes(events, takers, people);
      return (e: ClashEvent) => keys.has(clashKey(e));
    },
    face,
    // signed-in grown-ups and family screens; not the wall, not a kid's tablet
    canGive: (w?.rank || 0) >= RANK.family && !kidOf(w || null),
    reload: live.reload
  };
}

// ⚠️ one of two at once, for one person
export function ClashMark({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <span className="clash" role="img" aria-label="At the same time as another">
      ⚠️
    </span>
  );
}

// the face of whoever is taking it: their first letter, in their color
export function FaceDot({ face }: { face: Face | null }) {
  if (!face) return null;
  return (
    <span
      className="face"
      style={{ background: face.color }}
      role="img"
      aria-label={`${face.name} is taking it`}
      title={`${face.name} is taking it`}
    >
      <span translate="no">{face.name.slice(0, 1).toUpperCase()}</span>
    </span>
  );
}

// the sheet that gives one out: its own file, loaded when it's opened (the wall never opens it)
const Sheet_ = lazy(() => import('./TakeSheet.tsx').then(m => ({ default: m.TakeSheet })));
export const TakeSheet = (p: TakeProps) => (
  <Suspense fallback={null}>
    <Sheet_ {...p} />
  </Suspense>
);
