/*
===============================================================================
 Family Chalk Planner | Screens | Pages | DueFor.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🦷 Due for, on the Reminders page: check-ups that come round (the
     dentist every 6 months), each with the words that find it on the
     calendar. One that's due says so first; the others say when the last
     one was, or the next one is. + Check-up adds one; ✎ changes it.
     Nothing is booked by itself (server/duefor.ts).

 Used by:
     web/src/pages/Reminders.tsx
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
import { locale } from '../../../shared/i18n.ts';
import { post } from '../lib/api.ts';
import { useLive } from '../lib/live.ts';
import { Btn, Field, Segs } from '../ui/bits.tsx';
import { Sheet, useChanged } from '../ui/Sheet.tsx';

type Unit = 'weeks' | 'months';
export type DueItem = {
  id: string;
  title: string;
  words: string[];
  every: number;
  unit: Unit;
  last: string | null;
  next: string | null;
  due: boolean;
};
export const useDueFor = () => useLive<{ items: DueItem[] }>('api/duefor', ['duefor', 'calendar']);
const day = (ds: string) =>
  new Date(ds + 'T12:00:00Z').toLocaleDateString(locale() || 'en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  });

export function DueForSection({ can }: { can: boolean }) {
  const live = useDueFor();
  const [edit, setEdit] = useState<Partial<DueItem> | null>(null);
  const [err, setErr] = useState('');
  const items = (live.data?.items || []).slice().sort((a, b) => Number(b.due) - Number(a.due));
  if (!items.length && !can) return null;
  const run = async (path: string, body: unknown) => {
    setErr('');
    try {
      await post(path, body);
      live.reload();
      setEdit(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  return (
    <section className="section" id="dueFor">
      <h3>
        <span className="emoji" aria-hidden="true">
          🦷
        </span>{' '}
        Due for
      </h3>
      <p className="dim">Check-ups that come round. When none is on the calendar in time, it says so here.</p>
      {items.map(it => (
        <div className="lrow" key={it.id}>
          <span className={'t' + (it.due ? '' : ' dim')}>
            <b translate="no">{it.title}</b>{' '}
            {it.due ? (
              <span className="due">is due{it.last ? ` (last ${day(it.last)})` : ''}</span>
            ) : it.next ? (
              `next ${day(it.next)}`
            ) : (
              `last ${day(it.last!)}`
            )}
          </span>
          {can && (
            <Btn kind="round" aria-label={`Change ${it.title}`} onClick={() => setEdit(it)}>
              ✎
            </Btn>
          )}
        </div>
      ))}
      {can && <Btn onClick={() => setEdit({ title: '', words: [], every: 6, unit: 'months' })}>+ Check-up</Btn>}
      <div className="err">{!edit && err}</div>
      {edit && (
        <DueSheet
          it={edit}
          err={err}
          onClose={() => {
            setEdit(null);
            setErr('');
          }}
          onSave={d => run('api/duefor', d)}
          onDelete={edit.id ? () => run('api/duefor/delete', { id: edit.id }) : undefined}
        />
      )}
    </section>
  );
}

function DueSheet({
  it: start,
  err,
  onClose,
  onSave,
  onDelete
}: {
  it: Partial<DueItem>;
  err: string;
  onClose: () => void;
  onSave: (d: { id?: string; title: string; words: string; every: number; unit: Unit }) => void;
  onDelete?: () => void;
}) {
  const [title, setTitle] = useState(start.title || '');
  const [words, setWords] = useState((start.words || []).join(', '));
  const [every, setEvery] = useState(String(start.every || 6));
  const [unit, setUnit] = useState<Unit>(start.unit || 'months');
  const changed = useChanged({ title, words, every, unit });
  return (
    <Sheet title={start.id ? 'Change the check-up' : 'A check-up that comes round'} onClose={onClose} dirty={changed}>
      <form
        onSubmit={e => {
          e.preventDefault();
          onSave({ id: start.id, title, words, every: Number(every), unit });
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <Field
          label="What"
          value={title}
          maxLength={40}
          onChange={e => setTitle(e.target.value)}
          placeholder="Dentist"
        />
        <Field
          label="Found on the calendar by"
          value={words}
          maxLength={200}
          onChange={e => setWords(e.target.value)}
          placeholder="dentist, dental"
        />
        <div className="row">
          <Field
            label="Every"
            type="number"
            min={1}
            max={unit === 'weeks' ? 52 : 12}
            value={every}
            onChange={e => setEvery(e.target.value)}
          />
          <div>
            <Segs
              label="Weeks or months"
              value={unit}
              options={[
                ['weeks', 'weeks'],
                ['months', 'months']
              ]}
              onChange={setUnit}
            />
          </div>
        </div>
        <div className="err">{err}</div>
        <div className="actions">
          {onDelete && (
            <Btn kind="warn" className="left" onClick={onDelete}>
              Remove
            </Btn>
          )}
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn kind="go" type="submit">
            Save
          </Btn>
        </div>
      </form>
    </Sheet>
  );
}
