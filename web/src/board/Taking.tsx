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
     event (in their color; the event keeps its own), and the sheet that
     gives it out: anyone on the family list, "I'll take it", or nobody,
     and for a repeating one, just this one or every time. Signed-in
     grown-ups and family screens may give events out; the wall and a
     kid's tablet may not.

 Used by:
     web/src/board/Board.tsx, Month.tsx, MinimalPanel.tsx, Alerts.tsx,
     EventEditor.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import { useState } from 'react';
import { colorOf } from '../../../shared/chores.ts';
import type { ChoresView, Person } from '../../../shared/chores.ts';
import { eventKey, takerOf } from '../../../shared/taking.ts';
import type { Keyed, Taker } from '../../../shared/taking.ts';
import { post } from '../lib/api.ts';
import { useLive } from '../lib/live.ts';
import { RANK, kidOf, useWho } from '../lib/who.ts';
import { Btn, Segs } from '../ui/bits.tsx';
import { Sheet } from '../ui/Sheet.tsx';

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
    face,
    // signed-in grown-ups and family screens; not the wall, not a kid's tablet
    canGive: (w?.rank || 0) >= RANK.family && !kidOf(w || null),
    reload: live.reload
  };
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

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ----------------------- //
// | Who's taking it? | //
// ----------------------- //
export function TakeSheet({
  ev,
  title,
  onClose
}: {
  ev: Keyed & { recurring?: boolean };
  title: string; // the event's
  onClose: () => void;
}) {
  const t = useTaking();
  const now = takerOf(t.takers, ev);
  const [every, setEvery] = useState<'one' | 'all'>('one');
  const [err, setErr] = useState('');
  const key = eventKey(ev);
  async function give(who: string | null) {
    setErr('');
    try {
      await post('api/taking', { key, who, every: !!ev.occ && every === 'all' });
      t.reload();
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  return (
    <Sheet title="Who’s taking it?" onClose={onClose} id="takeSheet">
      <p className="dim" translate="no">
        {title}
      </p>
      {ev.occ && (
        <Segs
          value={every}
          onChange={setEvery}
          label="Which events"
          options={[
            ['one', 'Just this one'],
            ['all', 'Every time']
          ]}
        />
      )}
      <div className="takers">
        {t.me && (
          <Btn kind="go" onClick={() => give(t.me)} aria-pressed={now === t.me}>
            🙋 I’ll take it
          </Btn>
        )}
        {t.people.map(p => (
          <Btn key={p.id} onClick={() => give(p.id)} aria-pressed={now === p.id}>
            <FaceDot face={t.face(p.id)} /> <span translate="no">{p.name}</span>
          </Btn>
        ))}
        <Btn onClick={() => give(null)} aria-pressed={!now}>
          Nobody
        </Btn>
      </div>
      {!t.people.length && <p className="dim">Add the family in 🧹 Chores → ✎ Change the list first.</p>}
      <div className="err" role="alert">
        {err}
      </div>
    </Sheet>
  );
}
