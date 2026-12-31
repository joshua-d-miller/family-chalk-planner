/*
===============================================================================
 Family Chalk Planner | Screens | Pages | MyDay.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-11-28
 Updated:   2026-12-23

 Purpose:
     🌟 My day: one kid's day, extra large. Today's events that are theirs
     (their name in the title, or a calendar named for them; "everyone"
     and "family" ones too), their routines, and the next countdown in
     sleeps, and 📚 their shelf of books read. On a kid's tablet it's always theirs; anywhere else, tap a
     kid's name.

 Used by:
     web/src/App.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.4.0     2026-11-28   joshua    New file.
                        claude

 1.7.0     2026-12-23   joshua    📚 Their shelf of books read.
                        claude
===============================================================================
*/

import { useState } from 'react';
import type { ChoresView } from '../../../shared/chores.ts';
import { CountdownCard } from '../board/Countdown.tsx';
import { post } from '../lib/api.ts';
import { useCountdowns, useSleeps } from '../lib/countdowns.ts';
import { useLive } from '../lib/live.ts';
import { RANK } from '../lib/who.ts';
import type { Who } from '../lib/who.ts';
import { Page } from '../ui/Page.tsx';
import { Shelf } from './Reading.tsx';
import { Routines } from './Routines.tsx';
import { RunningTimers } from '../ui/TimerRing.tsx';
import type { Step } from './Routines.tsx';
import './chores.css';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------- //
// | Whose is it | //
// --------------- //
// An event is a kid's when their name is a word in its title ("Theo's       //
// soccer", "Dentist - Theo") or its calendar is named for them; one for     //
// everyone or the family is theirs too. Calendars have no owner, so this    //
// is what there is to go on.                                                //
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function isTheirs(e: { title: string; cal?: string }, name: string) {
  const word = (w: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(w)}($|[^\\p{L}\\p{N}])`, 'iu');
  return word(name).test(e.title) || word(name).test(e.cal || '') || /\b(everyone|family)\b/i.test(e.title);
}

interface Today {
  today: string;
  events: { date: string; title: string; time: string | null; cal?: string; sort?: number }[];
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------ //
// | The page | //
// ------------ //
export function MyDay({ who }: { who: Who | null }) {
  const live = useLive<ChoresView>('api/chores', ['chores']);
  const day = useLive<Today>('api/upnext?today=1', ['calendar']).data;
  const next = useCountdowns()[0];
  const sleeps = useSleeps();
  const [picked, setPicked] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const d = live.data;
  const kids = (d?.people || []).filter(p => p.kid);
  // (a kid picked here who's since been taken off the list: the first one)
  const person = d?.mine || kids.find(k => k.id === picked)?.id || kids[0]?.id || null;
  const me = d?.people.find(p => p.id === person);
  const mine = (day?.events || []).filter(e => me && isTheirs(e, me.name));
  const can = (s: Step) => (who?.rank || 0) >= RANK.family || (!!d?.mine && s.who.includes(d.mine));
  async function tick(s: Step) {
    if (!d || !can(s)) return;
    setErr('');
    try {
      const v = await post<ChoresView>('api/chores/check', {
        id: s.c.id,
        undo: s.done >= s.c.times,
        person: s.person
      });
      live.set({ ...v, mine: d.mine });
    } catch (e) {
      setErr((e as Error).message);
      live.reload();
    }
  }
  const date = day
    ? new Intl.DateTimeFormat(document.documentElement.lang || 'en', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC'
      }).format(new Date(day.today + 'T12:00:00Z'))
    : '';
  return (
    <Page id="myday" title={me ? `${me.name}’s day` : 'My day'} who={who}>
      {!d?.mine && kids.length > 1 && (
        <div className="chtabs" id="mdKids">
          {kids.map(k => (
            <button
              key={k.id}
              type="button"
              className={k.id === person ? 'on' : ''}
              aria-pressed={k.id === person}
              onClick={() => setPicked(k.id)}
            >
              <span translate="no">{k.name}</span>
            </button>
          ))}
        </div>
      )}
      <div className="err">{err || (live.error && live.error.message)}</div>
      {d && !me && <div className="empty">Mark the kids in Chores (Change the list) to see their day.</div>}
      {me && (
        <>
          <div className="mddate" translate="no">
            {date}
          </div>
          <RunningTimers />
          {next && (
            <div className="chcd">
              <CountdownCard c={next} sleeps={sleeps} chain />
            </div>
          )}
          <section className="section mdtoday" id="mdToday">
            <h3>Today</h3>
            {day && !mine.length && <div className="dim">Nothing just for you today</div>}
            <ul>
              {mine.map((e, i) => (
                <li key={i}>
                  {e.time && <span className="mdtime">{e.time}</span>}
                  <span translate="no">{e.title}</span>
                </li>
              ))}
            </ul>
          </section>
          {d && <Routines d={{ ...d, mine: person }} can={can} tick={tick} big />}
          <Shelf kid={me.id} name={me.name} can={(who?.rank || 0) >= RANK.family || d?.mine === me.id} />
        </>
      )}
    </Page>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
