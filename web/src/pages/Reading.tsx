/*
===============================================================================
 Family Chalk Planner | Screens | Pages | Reading.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     📚 The reading log: each book a kid reads is a small book on their
     shelf, newest first. The 📚 Reading page has a tab for each kid; 🌟
     My day shows the kid's own. A family screen adds one for any kid, a
     kid's tablet for its own kid (server/books.ts).

 Used by:
     web/src/App.tsx, web/src/pages/MyDay.tsx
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
import type { ChoresView } from '../../../shared/chores.ts';
import { post } from '../lib/api.ts';
import { useLive } from '../lib/live.ts';
import { RANK } from '../lib/who.ts';
import type { Who } from '../lib/who.ts';
import { Btn } from '../ui/bits.tsx';
import { Page } from '../ui/Page.tsx';
import './chores.css';

type Book = { id: string; kid: string; title: string; date: string };
// each book its own color, the same every time (from its title)
const hue = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------- //
// | One shelf | //
// -------------- //
export function Shelf({ kid, name, can }: { kid: string; name: string; can: boolean }) {
  const live = useLive<{ books: Book[] }>('api/books', ['books']);
  const [title, setTitle] = useState('');
  const [err, setErr] = useState('');
  const books = (live.data?.books || []).filter(b => b.kid === kid);
  const run = async (path: string, body: unknown) => {
    setErr('');
    try {
      await post(path, body);
      live.reload();
      return true;
    } catch (e) {
      setErr((e as Error).message);
      return false;
    }
  };
  return (
    <section className="section shelfbox" id="shelf">
      <h3>
        <span className="emoji" aria-hidden="true">
          📚
        </span>{' '}
        Books read <span className="dim">{books.length || ''}</span>
      </h3>
      {live.data && !books.length && <div className="dim">No books on the shelf yet</div>}
      <ul className="shelf" aria-label={`${name}’s shelf`}>
        {books.map(b => (
          <li key={b.id} className="book" style={{ background: `hsl(${hue(b.title)} 45% 42%)` }} title={b.title}>
            <span translate="no">{b.title}</span>
            {can && (
              <button
                type="button"
                className="bookx"
                aria-label={`Take ${b.title} off`}
                onClick={() => run('api/books/delete', { id: b.id })}
              >
                ✕
              </button>
            )}
          </li>
        ))}
      </ul>
      {can && (
        <form
          className="row"
          onSubmit={async e => {
            e.preventDefault();
            if (title.trim() && (await run('api/books', { kid, title }))) setTitle('');
          }}
        >
          <input
            aria-label="A book read"
            placeholder="A book read"
            value={title}
            maxLength={80}
            onChange={e => setTitle(e.target.value)}
          />
          <Btn kind="go" type="submit">
            + Book
          </Btn>
        </form>
      )}
      <div className="err">{err}</div>
    </section>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------ //
// | The page | //
// ------------ //
export function Reading({ who }: { who: Who | null }) {
  const d = useLive<ChoresView>('api/chores', ['chores']).data;
  const [picked, setPicked] = useState<string | null>(null);
  const kids = (d?.people || []).filter(p => p.kid);
  const kid = kids.find(k => k.id === (d?.mine || picked)) || kids[0];
  const can = (who?.rank || 0) >= RANK.family || (!!d?.mine && d.mine === kid?.id);
  return (
    <Page id="reading" title="Reading" who={who}>
      {!d?.mine && kids.length > 1 && (
        <div className="chtabs">
          {kids.map(k => (
            <button
              key={k.id}
              type="button"
              className={k.id === kid?.id ? 'on' : ''}
              aria-pressed={k.id === kid?.id}
              onClick={() => setPicked(k.id)}
            >
              <span translate="no">{k.name}</span>
            </button>
          ))}
        </div>
      )}
      {d && !kid && <div className="empty">Mark the kids in Chores (Change the list) to give them a shelf.</div>}
      {kid && <Shelf kid={kid.id} name={kid.name} can={can} />}
    </Page>
  );
}
