/*
===============================================================================
 Family Chalk Planner | Screens | Pages | Shopping.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🛒 The shopping list: add, tick off at the store (and put what's
     ticked in the 🥫 pantry, if this screen says so), clear the ticked
     ones. With Home Assistant it's Home Assistant's list, asked again
     every minute, as it changes there too.

 Used by:
     web/src/App.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import { useEffect, useState } from 'react';
import { post } from '../lib/api.ts';
import { useLive } from '../lib/live.ts';
import { RANK } from '../lib/who.ts';
import type { Who } from '../lib/who.ts';
import { Btn, Field } from '../ui/bits.tsx';
import { Page } from '../ui/Page.tsx';
import './lists.css';

type View = { items: { id: string; name: string; done: boolean }[]; ha: boolean };
const PANTRY_KEY = 'chalk.shopToPantry'; // this screen's choice

export function Shopping({ who }: { who: Who | null }) {
  const live = useLive<View>('api/shopping', ['shopping']);
  const reload = live.reload;
  useEffect(() => {
    if (!live.data?.ha) return;
    const t = setInterval(reload, 60e3);
    return () => clearInterval(t);
  }, [live.data?.ha, reload]);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [toPantry, setToPantry] = useState(() => localStorage.getItem(PANTRY_KEY) === '1');
  const can = (who?.rank || 0) >= RANK.family;
  const items = live.data?.items || [];
  const run = async (path: string, body: unknown) => {
    setErr('');
    try {
      live.set(await post<View>(path, body));
      return true;
    } catch (e) {
      setErr((e as Error).message);
      return false;
    }
  };
  return (
    <Page
      id="shopping"
      title="Shopping list"
      who={who}
      tools={
        can && items.some(i => i.done) && <Btn onClick={() => run('api/shopping/clear', {})}>Clear the ticked ones</Btn>
      }
    >
      {can && (
        <form
          className="row"
          onSubmit={async e => {
            e.preventDefault();
            if (name.trim() && (await run('api/shopping/item', { name }))) setName('');
          }}
        >
          <Field label="Add" value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder="milk…" />
          <Btn kind="go" type="submit">
            + Add
          </Btn>
        </form>
      )}
      <div className="err">{err || live.error?.message}</div>
      {live.data?.ha && <p className="dim">Kept in Home Assistant’s list.</p>}
      {live.data && !items.length && <div className="empty">Nothing on the list.</div>}
      <section className="section">
        {items.map(i => (
          <button
            key={i.id}
            type="button"
            className={'check' + (i.done ? ' done' : '')}
            aria-pressed={i.done}
            disabled={!can}
            onClick={() => run('api/shopping/check', { id: i.id, done: !i.done, pantry: toPantry })}
          >
            <span className="box" aria-hidden="true">
              {i.done ? '✓' : ''}
            </span>
            <span className="t" translate="no">
              {i.name}
            </span>
          </button>
        ))}
      </section>
      {can && (
        <label className="dim">
          <input
            type="checkbox"
            checked={toPantry}
            onChange={e => {
              setToPantry(e.target.checked);
              localStorage.setItem(PANTRY_KEY, e.target.checked ? '1' : '0');
            }}
          />{' '}
          🥫 Put what I tick in the pantry
        </label>
      )}
    </Page>
  );
}
