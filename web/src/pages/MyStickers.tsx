/*
===============================================================================
 Family Chalk Planner | Screens | Pages | MyStickers.tsx
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-06
 Updated:   2026-12-06

 Purpose:
     🖍️ My stickers, on a kid's tablet: the stickers made from their
     drawings, newest first, big, with a name and the day it was made.
     Ones a grown-up hasn't seen yet say so. A kid may delete their own,
     but only after saying yes twice (the second time with the buttons the
     other way round, so a quick double tap doesn't do it).

 Used by:
     web/src/App.tsx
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
import { post, url } from '../lib/api.ts';
import { locale } from '../../../shared/i18n.ts';
import { kidOf } from '../lib/who.ts';
import type { Who } from '../lib/who.ts';
import { Btn } from '../ui/bits.tsx';
import { Page } from '../ui/Page.tsx';
import { stickerSrc, useKids } from '../board/draw/KidsPack.tsx';
import type { Drawing } from '../board/draw/StickerMaker.tsx';
import '../board/draw/draw.css';

export function MyStickers({ who }: { who: Who | null }) {
  const kids = useKids();
  const [ask, setAsk] = useState<{ d: Drawing; twice: boolean } | null>(null);
  const [err, setErr] = useState('');
  const mine = kidOf(who) ? kids.data?.drawings || [] : [];
  const day = (s: string) => new Date(s.slice(0, 10) + 'T12:00').toLocaleDateString(locale(), { dateStyle: 'medium' });
  const del = (d: Drawing) =>
    post(`api/kids/drawings/${d.id}/delete`, {}).then(
      () => (setAsk(null), kids.reload()),
      e => (setAsk(null), setErr((e as Error).message))
    );
  return (
    <Page id="myStickers" title="My stickers" who={who}>
      <div className="err">{err || kids.error?.message}</div>
      {!kidOf(who) && <div className="empty">My stickers are on a kid’s own tablet.</div>}
      {kids.data && kidOf(who) && !mine.length && (
        <div className="empty">No stickers yet. Tap 📷 Make a sticker on your chores to make one from a drawing.</div>
      )}
      <div className="mygrid">
        {mine.map(d => (
          <div className="mytile" key={d.id} data-id={d.id}>
            <img alt={d.name} src={url(stickerSrc(d))} />
            <b translate="no">{d.name}</b>
            <small>{day(d.made)}</small>
            {d.status === 'waiting' && <small className="mywait">Waiting for a grown-up</small>}
            <Btn onClick={() => setAsk({ d, twice: false })}>Delete</Btn>
          </div>
        ))}
      </div>
      {ask && (
        <div className="myback">
          <div className="myask" id="myAsk" role="alertdialog">
            {!ask.twice ? (
              <>
                <p>
                  Delete your <span translate="no">{ask.d.name}</span>?
                </p>
                <Btn kind="go" onClick={() => setAsk(null)}>
                  Keep it
                </Btn>
                <Btn onClick={() => setAsk({ d: ask.d, twice: true })}>Delete</Btn>
              </>
            ) : (
              <>
                <p>Are you really sure? It’ll be gone for good</p>
                <Btn onClick={() => del(ask.d)}>Delete it for good</Btn>
                <Btn kind="go" onClick={() => setAsk(null)}>
                  No, keep it
                </Btn>
              </>
            )}
          </div>
        </div>
      )}
    </Page>
  );
}
