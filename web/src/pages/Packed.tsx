/*
===============================================================================
 Family Chalk Planner | Screens | Pages | Packed.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🎒 Packed lunches, on the 🍎 School lunch page: the next school days,
     a line per kid with their school menu beside it. What goes in it,
     and who's packing it if someone chooses (else it's "to pack" for
     whoever gets to it); tick it packed. 🛒 puts what's still to pack on
     the shopping list.

 Used by:
     web/src/pages/Lunch.tsx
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
import { post } from '../lib/api.ts';
import { useLive } from '../lib/live.ts';
import type { LunchDay, LunchMenu } from '../lib/lunch.ts';
import { locale } from '../../../shared/i18n.ts';
import { Btn, Field, Pick } from '../ui/bits.tsx';
import { Sheet, useChanged } from '../ui/Sheet.tsx';

type Person = { id: string; name: string };
type Lunch = { kid: string; date: string; items: string[]; packed: boolean; who: string | null };
type View = { kids: Person[]; grownups: Person[]; lunches: Lunch[] };
const SCHOOL_DAYS = 5;

// the next school days (Monday to Friday) from today
// shortcut: holidays and days off still show; leave them empty, or skip them once the board knows school days
export function schoolDays(today: string): string[] {
  const out: string[] = [];
  for (let d = new Date(today + 'T12:00:00Z'); out.length < SCHOOL_DAYS; d.setUTCDate(d.getUTCDate() + 1))
    if (d.getUTCDay() % 6) out.push(d.toISOString().slice(0, 10));
  return out;
}

export function PackedLunches({
  today,
  can,
  menus,
  menuDays
}: {
  today: string;
  can: boolean;
  menus: LunchMenu[];
  menuDays: LunchDay[];
}) {
  const days = schoolDays(today);
  const span = Math.round((Date.parse(days[days.length - 1]) - Date.parse(today)) / 864e5) + 1;
  const live = useLive<View>(`api/packed?from=${today}&days=${span}`, ['packed', 'chores']);
  const [edit, setEdit] = useState<Lunch | null>(null);
  const [err, setErr] = useState('');
  const [shopped, setShopped] = useState('');
  const v = live.data;
  if (!v?.kids.length) return null;
  const nameOf = (id: string | null) => v.grownups.find(g => g.id === id)?.name;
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
  // that kid's school lunch that day ("🍎 Walking Taco"), from the menus they're on
  const school = (kid: string, date: string) =>
    menuDays
      .filter(d => d.date === date && menus.some(m => m.id === d.menu && m.people.includes(kid)))
      .flatMap(d => (d.entrees.length ? d.entrees : d.box))
      .join(' · ');
  const dayName = (ds: string) =>
    new Date(ds + 'T12:00:00').toLocaleDateString(locale() || 'en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    });

  async function shop() {
    setErr('');
    try {
      const r = await post<{ added: string[]; already: string[]; inPantry: string[] }>('api/packed/shop', {
        from: today,
        days: span
      });
      setShopped(
        [
          r.added.length ? `🛒 Added ${r.added.join(', ')}` : '🛒 Nothing new to add',
          r.inPantry.length && `🥫 In the pantry: ${r.inPantry.join(', ')}`,
          r.already.length && `On the list already: ${r.already.join(', ')}`
        ]
          .filter(Boolean)
          .join(' · ')
      );
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <section className="section packed">
      <h3>
        <span className="emoji" aria-hidden="true">
          🎒
        </span>{' '}
        Packed lunches
      </h3>
      {can && v.lunches.some(l => !l.packed) && <Btn onClick={shop}>🛒 Add to the shopping list</Btn>}
      {shopped && (
        <p className="dim" role="status">
          {shopped}
        </p>
      )}
      <div className="err">{!edit && err}</div>
      {days.map(date => (
        <div key={date}>
          <h4>{dayName(date)}</h4>
          {v.kids.map(k => {
            const l = v.lunches.find(x => x.kid === k.id && x.date === date);
            const menu = school(k.id, date);
            return (
              <div className="lrow" key={k.id}>
                {l ? (
                  <button
                    type="button"
                    className={'check' + (l.packed ? ' done' : '')}
                    aria-pressed={l.packed}
                    aria-label={`${k.name}’s lunch: ${l.items.join(', ')}`}
                    disabled={!can}
                    onClick={() => run('api/packed/check', { kid: k.id, date, packed: !l.packed })}
                  >
                    <span className="box" aria-hidden="true">
                      {l.packed ? '✓' : ''}
                    </span>
                    <span className="t">
                      <b translate="no">{k.name}</b> <span translate="no">{l.items.join(', ')}</span>
                      <span className="meta">
                        {l.packed ? 'packed' : nameOf(l.who) ? `${nameOf(l.who)} is packing it` : 'to pack'}
                        {menu && <span translate="no"> · 🍎 {menu}</span>}
                      </span>
                    </span>
                  </button>
                ) : (
                  <span className="t dim">
                    <b translate="no">{k.name}</b>
                    {menu ? <span translate="no"> 🍎 {menu}</span> : ' —'}
                  </span>
                )}
                {can && (
                  <Btn
                    kind="round"
                    aria-label={l ? `Change ${k.name}’s lunch` : `Pack ${k.name}’s lunch`}
                    onClick={() => setEdit(l || { kid: k.id, date, items: [], packed: false, who: null })}
                  >
                    {l ? '✎' : '🎒'}
                  </Btn>
                )}
              </div>
            );
          })}
        </div>
      ))}
      {edit && (
        <PackSheet
          lunch={edit}
          title={`${v.kids.find(k => k.id === edit.kid)?.name}’s lunch, ${dayName(edit.date)}`}
          grownups={v.grownups}
          err={err}
          onClose={() => {
            setEdit(null);
            setErr('');
          }}
          onSave={(items, who) => run('api/packed', { kid: edit.kid, date: edit.date, items, who })}
        />
      )}
    </section>
  );
}

function PackSheet({
  lunch,
  title,
  grownups,
  err,
  onClose,
  onSave
}: {
  lunch: Lunch;
  title: string;
  grownups: Person[];
  err: string;
  onClose: () => void;
  onSave: (items: string[], who: string | null) => void;
}) {
  const [items, setItems] = useState(lunch.items.join(', '));
  const [who, setWho] = useState(lunch.who || '');
  const changed = useChanged({ items, who }); // (✕ with changes: "Discard your changes?")
  return (
    <Sheet title={title} onClose={onClose} dirty={changed}>
      <form
        onSubmit={e => {
          e.preventDefault();
          onSave(items.split(/[,\n]/), who || null);
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <Field
          label="What goes in it"
          value={items}
          maxLength={600}
          placeholder="PB&J, apple, crackers"
          onChange={e => setItems(e.target.value)}
        />
        <Pick label="Who’s packing it" value={who} onChange={e => setWho(e.target.value)}>
          <option value="">Whoever gets to it</option>
          {grownups.map(g => (
            <option key={g.id} value={g.id} translate="no">
              {g.name}
            </option>
          ))}
        </Pick>
        <div className="err">{err}</div>
        <div className="actions">
          {lunch.items.length > 0 && (
            <Btn kind="warn" className="left" onClick={() => onSave([], null)}>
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
