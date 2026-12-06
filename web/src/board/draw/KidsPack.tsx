/*
===============================================================================
 Family Chalk Planner | Screens | Board | Draw | KidsPack.tsx
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     🖍️ Kids' drawings in ⭐ Pictures: the stickers kept for the board,
     newest first, to place like any picture. A signed-in grown-up also
     sees what's waiting (Put it on the board / Just for them) and what's
     kept just for a kid, and each one's ⋯ menu: rename, on or off the
     board, delete (asked first). The family screen places them only.
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-06   joshua    New file.
                        claude
===============================================================================
*/

import { useState } from 'react';
import { post, url } from '../../lib/api.ts';
import { useLive } from '../../lib/live.ts';
import type { Drawing } from './StickerMaker.tsx';
import type { Stamp } from './Library.tsx';

export type KidsList = { on: boolean; ok: boolean; drawings: Drawing[] };
// a sticker's picture: on the board (kept), or a grown-up looking at any of them (?any=1)
export const stickerSrc = (d: Drawing) => '/api/kids/' + d.id + '.svg';
const look = (d: Drawing) => url(stickerSrc(d)) + (d.status === 'kept' ? '' : '?any=1');
// placed 96 across its long side, like a picture
export function stickerStamp(d: Drawing): Stamp {
  const k = 96 / Math.max(d.width, d.height);
  const src = stickerSrc(d);
  const [w, h] = [Math.round(d.width * k), Math.round(d.height * k)];
  return { name: d.name, items: [{ id: 0, k: 'g', x: 0, y: 0, w, h, src, still: src, mode: 'still' }] };
}
export const useKids = () => useLive<KidsList>('api/kids/drawings', ['kids']);
// on ⭐ Pictures, for a signed-in grown-up: how many of the kids' stickers are waiting for them
export function Waiting() {
  const k = useKids().data;
  const n = k?.on ? k.drawings.filter(d => d.status === 'waiting').length : 0;
  return n ? (
    <span className="kcount" aria-label={`${n} waiting`}>
      {n}
    </span>
  ) : null;
}

export function KidsPack({
  grownUp,
  pick,
  onMake
}: {
  grownUp: boolean;
  pick: (s: Stamp) => void;
  onMake: () => void;
}) {
  const kids = useKids();
  const [err, setErr] = useState('');
  const [menu, setMenu] = useState<string | null>(null);
  const all = kids.data?.drawings || [];
  const act = (p: Promise<unknown>) =>
    p.then(
      () => (setMenu(null), kids.reload()),
      e => setErr((e as Error).message)
    );
  const status = (d: Drawing, s: 'kept' | 'kid') => act(post(`api/kids/drawings/${d.id}/status`, { status: s }));
  const tile = (d: Drawing) => (
    <div className="ptile ktile" key={d.id} data-id={d.id}>
      <button
        type="button"
        className="ctile"
        title={d.name}
        disabled={d.status !== 'kept'}
        onClick={() => pick(stickerStamp(d))}
      >
        <img alt={d.name} src={look(d)} loading="lazy" />
        <span className="klbl" translate="no">
          {d.name}
        </span>
      </button>
      {grownUp && (
        <button type="button" className="kmore" aria-label={'More for ' + d.name} onClick={() => setMenu(d.id)}>
          ⋯
        </button>
      )}
      {menu === d.id && (
        <div className="kmenu" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const n = prompt('Its name', d.name);
              if (n && n.trim()) act(post(`api/kids/drawings/${d.id}/name`, { name: n.trim() }));
            }}
          >
            Rename
          </button>
          {d.status === 'kept' ? (
            <button type="button" role="menuitem" onClick={() => status(d, 'kid')}>
              Just for them
            </button>
          ) : (
            <button type="button" role="menuitem" onClick={() => status(d, 'kept')}>
              Put it on the board
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className="del"
            onClick={() => {
              if (confirm(`Delete ${d.name} for good? It can’t be brought back, except from a backup`))
                act(post(`api/kids/drawings/${d.id}/delete`, {}));
            }}
          >
            Delete
          </button>
          <button type="button" role="menuitem" onClick={() => setMenu(null)}>
            Close
          </button>
        </div>
      )}
    </div>
  );
  const waiting = all.filter(d => d.status === 'waiting');
  const kept = all.filter(d => d.status === 'kept');
  const theirs = all.filter(d => d.status === 'kid');
  return (
    <div className="kidspack" id="kidsPack">
      {err && <div className="err">{err}</div>}
      {kids.data && !kids.data.ok && <div className="empty">The stickers can’t be read right now.</div>}
      <button type="button" className="seg" id="smOpen" onClick={onMake}>
        📷 From a drawing
      </button>
      {grownUp && waiting.length > 0 && (
        <section className="kwait" id="kidsWaiting">
          <div className="sublbl">Waiting for a grown-up</div>
          {waiting.map(d => (
            <div className="kask" key={d.id} data-id={d.id}>
              <img alt={d.name} src={look(d)} />
              <span translate="no">
                {d.name}
                {d.kid ? ' · ' + d.kid : ''}
              </span>
              <button type="button" className="btn go" onClick={() => status(d, 'kept')}>
                Put it on the board
              </button>
              <button type="button" className="btn" onClick={() => status(d, 'kid')}>
                Just for them
              </button>
            </div>
          ))}
        </section>
      )}
      <div className="cgrid big pgrid">{kept.map(tile)}</div>
      {kids.data && !kept.length && (
        <div className="empty">No stickers yet. Tap 📷 From a drawing to make one from a drawing on paper.</div>
      )}
      {grownUp && theirs.length > 0 && (
        <section id="kidsTheirs">
          <div className="sublbl">Just for them (not on the board)</div>
          <div className="cgrid big pgrid">{theirs.map(tile)}</div>
        </section>
      )}
    </div>
  );
}
