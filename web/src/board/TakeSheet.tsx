/*
===============================================================================
 Family Chalk Planner | Screens | Board | TakeSheet.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🙋 Who's taking it?: the sheet that gives an event out. Anyone on the
     family list, "I'll take it", or nobody; for a repeating one, just this
     one or every time. Its name and day go with it, for the message to
     their phone (server/notify.ts). Loaded only when it's opened.

 Used by:
     web/src/board/Taking.tsx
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
import { eventKey, takerOf } from '../../../shared/taking.ts';
import type { Keyed } from '../../../shared/taking.ts';
import { post } from '../lib/api.ts';
import { Btn, Segs } from '../ui/bits.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { FaceDot, useTaking } from './Taking.tsx';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------- //
// | Who's taking it? | //
// -------------------- //
export type TakeProps = {
  ev: Keyed & { start: string };
  title: string; // the event's
  onClose: () => void;
};
export function TakeSheet({ ev, title, onClose }: TakeProps) {
  const t = useTaking();
  const now = takerOf(t.takers, ev);
  const [every, setEvery] = useState<'one' | 'all'>('one');
  const [err, setErr] = useState('');
  const key = eventKey(ev);
  async function give(who: string | null) {
    setErr('');
    try {
      // its name and day go too: the message to their phone (server/notify.ts)
      await post('api/taking', { key, who, every: !!ev.occ && every === 'all', title, date: ev.occ || ev.start });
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
