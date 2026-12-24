/*
===============================================================================
 Family Chalk Planner | Screens | Pages | Rundown.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-24

 Purpose:
     📋 My rundown: today and the next few days, what's one grown-up's (the
     events given to them, their chores today, the packed lunches given to
     them and every lunch still to pack), then the family's other events,
     lighter, so nothing is missed. An event given to them by someone else
     is marked "new" until they've seen it here; ⚠️ marks one person's two
     events at once. On a tablet, a page with a tab for each grown-up; on a
     phone, Minimal's List under Mine.

 Used by:
     web/src/App.tsx, web/src/board/MinimalPanel.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
 1.7.0     2026-12-24   joshua    The chores counted from shared/chores.ts.
                        claude
===============================================================================
*/

import { useEffect, useState } from 'react';
import type { ChoresView } from '../../../shared/chores.ts';
import { locale } from '../../../shared/i18n.ts';
import { eventKey, seriesKey, takerOf } from '../../../shared/taking.ts';
import { addDays } from '../board/Month.tsx';
import type { BoardEvent } from '../board/Month.tsx';
import { eventsOn } from '../board/MinimalPanel.tsx';
import { ClashMark, useTaking } from '../board/Taking.tsx';
import { useLive } from '../lib/live.ts';
import { useToday } from '../lib/today.ts';
import type { Who } from '../lib/who.ts';
import { Page } from '../ui/Page.tsx';
import { entries } from '../../../shared/chores.ts';
import './lists.css';

type Packed = {
  kids: { id: string; name: string }[];
  lunches: { kid: string; date: string; items: string[]; packed: boolean; who: string | null }[];
};
const DAYS = 4; // today and the next three
const seenKey = (person: string) => 'chalk.rundownSeen.' + person; // this screen's: when they last looked

export const dayLabel = (ds: string, today: string) =>
  ds === today
    ? 'Today'
    : ds === addDays(today, 1)
      ? 'Tomorrow'
      : new Date(ds + 'T12:00:00Z').toLocaleDateString(locale() || 'en-US', {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC'
        });

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------------------ //
// | One grown-up's next few days | //
// ------------------------------ //
export function RundownList({
  person,
  events,
  today,
  days = DAYS
}: {
  person: string;
  events: BoardEvent[];
  today: string;
  days?: number;
}) {
  const t = useTaking();
  const chores = useLive<ChoresView>('api/chores', ['chores']).data;
  const packed = useLive<Packed>(`api/packed?from=${today}&days=${days}`, ['packed', 'chores']).data;
  // "new": given to them by someone else since they last looked (on this screen)
  const [seen] = useState(() => +(localStorage.getItem(seenKey(person)) || 0));
  useEffect(() => {
    const t0 = setTimeout(() => localStorage.setItem(seenKey(person), String(Date.now())), 3000);
    return () => clearTimeout(t0);
  }, [person]);
  const isNew = (e: BoardEvent) => {
    const g = t.takers[eventKey(e) || ''] || (e.occ ? t.takers[seriesKey(e) || ''] : undefined);
    return !!g && g.who === person && g.by !== person && g.at > seen;
  };
  const clash = t.clashIn(events); // ⚠️ two at once
  const kidName = (id: string) => packed?.kids.find(k => k.id === id)?.name || '';
  const myChores = chores
    ? entries(chores, 'day').filter(
        en => !en.c.routine && en.done < en.c.times && (en.person ? en.person === person : en.who.includes(person))
      )
    : [];
  return (
    <div className="rundown">
      {Array.from({ length: days }, (_, i) => addDays(today, i)).map(ds => {
        const all = eventsOn(events, ds);
        const mine = all.filter(e => takerOf(t.takers, e) === person);
        const rest = all.filter(e => !mine.includes(e));
        const lunches = (packed?.lunches || []).filter(l => l.date === ds && !l.packed && (l.who === person || !l.who));
        const chore = ds === today ? myChores : [];
        const nothing = !mine.length && !lunches.length && !chore.length;
        return (
          <section className="section rday" key={ds}>
            <h3>{dayLabel(ds, today)}</h3>
            {mine.map((e, k) => (
              <div className="rline" key={'e' + k}>
                <span className="mt">{e.allDay ? '' : e.time}</span>
                <ClashMark on={clash(e)} />
                <span translate="no">{e.title}</span>
                {isNew(e) && <span className="new">new</span>}
              </div>
            ))}
            {lunches.map(l => (
              <div className="rline" key={'l' + l.kid}>
                <span className="mt" aria-hidden="true">
                  🎒
                </span>
                <span translate="no">{kidName(l.kid)}</span>
                <span>{l.who ? 'Lunch for you to pack' : 'Lunch to pack'}</span>
              </div>
            ))}
            {chore.map((en, k) => (
              <div className="rline" key={'c' + k}>
                <span className="mt" aria-hidden="true">
                  🧹
                </span>
                <span translate="no">{en.c.title}</span>
              </div>
            ))}
            {nothing && <div className="dim">Nothing of yours</div>}
            {rest.length > 0 && (
              <div className="rothers" aria-label="Everyone else’s">
                {rest.map((e, k) => {
                  const f = t.faceOf(e);
                  return (
                    <div className="rline light" key={'o' + k}>
                      <span className="mt">{e.allDay ? '' : e.time}</span>
                      <ClashMark on={clash(e)} />
                      <span translate="no">{e.title}</span>
                      {f && <span className="dim"> · {f.name}</span>}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------------------------------- //
// | The tablet's page: a tab per grown-up | //
// --------------------------------------- //
export function Rundown({ who }: { who: Who | null }) {
  const td = useToday().data;
  const t = useTaking();
  const grownups = t.people.filter(p => !p.kid);
  const [pick, setPick] = useState<string | null>(null);
  const cur = pick || t.me || grownups[0]?.id || null;
  const ym = td?.ym || '';
  const last = td ? addDays(td.today, DAYS - 1).slice(0, 7) : '';
  const a = useLive<{ events?: BoardEvent[] }>(ym ? 'api/month?ym=' + ym : '', ['calendar']).data?.events || [];
  const b =
    useLive<{ events?: BoardEvent[] }>(last && last !== ym ? 'api/month?ym=' + last : '', ['calendar']).data?.events ||
    [];
  return (
    <Page id="rundown" title="My rundown" who={who}>
      {!grownups.length && (
        <div className="empty">Add the family (the grown-ups too) in 🧹 Chores → ✎ Change the list.</div>
      )}
      {grownups.length > 1 && (
        <div className="segs" role="tablist" aria-label="Whose rundown">
          {grownups.map(p => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={p.id === cur}
              className={p.id === cur ? 'on' : undefined}
              onClick={() => setPick(p.id)}
              translate="no"
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
      {td && cur && (
        <RundownList
          key={cur}
          person={cur}
          // (the month's grid and the next one's share a week: once each)
          events={[
            ...a,
            ...b.filter(e => !a.some(x => x.title === e.title && x.start === e.start && x.time === e.time))
          ]}
          today={td.today}
        />
      )}
    </Page>
  );
}
