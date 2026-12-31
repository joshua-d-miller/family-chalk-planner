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
     ones. Each thing can say how much, and the list is grouped by aisle
     (each thing's aisle remembered by its name). With Home Assistant it's
     Home Assistant's list, asked again every minute, as it changes there
     too.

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
import { Sheet } from '../ui/Sheet.tsx';
import './lists.css';

type Item = { id: string; name: string; done: boolean; amount?: string; aisle?: string };
type View = { items: Item[]; ha: boolean; aisles: string[] };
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
  const [amount, setAmount] = useState('');
  const [edit, setEdit] = useState<Item | null>(null);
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
            if (name.trim() && (await run('api/shopping/item', { name, amount }))) {
              setName('');
              setAmount('');
            }
          }}
        >
          <Field label="Add" value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder="milk…" />
          <Field
            label="How much"
            value={amount}
            maxLength={30}
            onChange={e => setAmount(e.target.value)}
            placeholder="2 lb"
            size={8}
          />
          <Btn kind="go" type="submit">
            + Add
          </Btn>
        </form>
      )}
      <div className="err">{err || live.error?.message}</div>
      {live.data?.ha && <p className="dim">Kept in Home Assistant’s list.</p>}
      {live.data && !items.length && <div className="empty">Nothing on the list.</div>}
      {/* by aisle, the way the store is: the things with no aisle first */}
      {['', ...(live.data?.aisles || [])].map(aisle => {
        const here = items.filter(i => (i.aisle || '') === aisle);
        if (!here.length) return null;
        return (
          <section className="section" key={aisle || ' '}>
            {aisle && <h3 translate="no">{aisle}</h3>}
            {here.map(i => (
              <div className="lrow" key={i.id}>
                <button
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
                    {i.amount && <span className="meta">{i.amount}</span>}
                  </span>
                </button>
                {can && (
                  <Btn kind="round" aria-label={`Change ${i.name}`} onClick={() => setEdit(i)}>
                    ✎
                  </Btn>
                )}
              </div>
            ))}
          </section>
        );
      })}
      {edit && (
        <ItemSheet
          item={edit}
          aisles={live.data?.aisles || []}
          onSave={async change => {
            if (await run('api/shopping/change', { id: edit.id, ...change })) setEdit(null);
          }}
          onClose={() => setEdit(null)}
        />
      )}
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

// how much, and which aisle (the board remembers the aisle by the thing's name, for next time)
function ItemSheet({
  item,
  aisles,
  onSave,
  onClose
}: {
  item: Item;
  aisles: string[];
  onSave: (change: { amount: string; aisle: string }) => void;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(item.amount || '');
  const [aisle, setAisle] = useState(item.aisle || '');
  return (
    <Sheet title={item.name} onClose={onClose} id="shopSheet">
      <form
        onSubmit={e => {
          e.preventDefault();
          onSave({ amount, aisle });
        }}
      >
        <Field
          label="How much"
          value={amount}
          maxLength={30}
          onChange={e => setAmount(e.target.value)}
          placeholder="2 lb"
        />
        <Field
          label="Aisle"
          value={aisle}
          maxLength={30}
          list="shopAisles"
          onChange={e => setAisle(e.target.value)}
          placeholder="Dairy"
        />
        <datalist id="shopAisles">
          {aisles.map(a => (
            <option key={a} value={a} />
          ))}
        </datalist>
        <p className="dim">The aisle is remembered for next time.</p>
        <Btn kind="go" type="submit">
          Save
        </Btn>
      </form>
    </Sheet>
  );
}
