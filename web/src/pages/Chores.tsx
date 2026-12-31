/*
===============================================================================
 Family Chalk Planner | Screens | Pages | Chores.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-11-07
 Updated:   2026-12-24

 Purpose:
     Chores: today's, this week's and this month's, a column per person
     and per group that shares one. Tap to tick off (a chore done several
     times: once per tap). On a kid's tablet: only theirs. Signed-in
     people can change the list (✎). In the Home Assistant app, the to-do
     lists picked in the console follow, ticked off the same way.

 Used by:
     web/src/App.tsx
     web/src/board/Notes.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    The new screens (React + TypeScript): meal
                        colby     plan, reminders, timers, pantry, jars and
                        claude    chores.

                                  The new board: the family's style, each
                                  month's title and holiday border, polaroids,
                                  drawn jars.

                                  The new screens take over: /, /edit and
                                  /chores are the React board; the old one
                                  stays at /classic.

 0.14.0    2026-11-07   joshua    📅 Calendar only on the wall (everywhere else
                        claude    the bar has it).

 1.0.0     2026-11-14   joshua    Home Assistant's to-do lists, under the
                        claude    board's own chores.

 1.1.0    2026-11-17   joshua    A kid's tablet: the next countdown, big,
                        claude    with its paper chain.

 1.2.0    2026-11-21   joshua    The page's ✕ goes back to where a swipe
                        claude    came from (the week or the calendar).
                                  The chores stay in the family's words in
                                  another language.

 1.3.0    2026-11-26   joshua    Swipes through the pinned pages (lib/
                        claude    swipePages.ts), not just back; its 2
                                  quiet minutes are swipePages.ts' now.

 1.4.0     2026-11-28   joshua    Morning and bedtime routines above the
                        claude    lists; a chore's picture; on a kid's tablet,
                                  the timers running now.

 1.5.0     2026-12-06   joshua    On a kid's tablet, while Kids' stickers are
                        claude    on: 📷 Make a sticker (it waits for a
                                  grown-up) and 🖍️ My stickers.

 1.6.0    2026-12-13   joshua    The sticker maker downloads only when a kid's
                        claude    tablet makes one (a wall shows chores too).

 1.6.0    2026-12-15   joshua    📋 Chart: the week's daily chores, each person
                        claude    down the side, the days across.
 1.7.0     2026-12-24   joshua    What's on the page (entries) moved to
                        claude    shared/chores.ts.
===============================================================================
*/

import { backToBoard, swipedFrom } from '../lib/swipePages.ts';
import { useShell } from '../ui/Shell.tsx';
import { useEffect, useMemo, useState } from 'react';
import type { Chore, ChoreProgress, ChoresView, Every, HaTodoView, Person } from '../../../shared/chores.ts';
import { colorOf, entries, whoseTurn } from '../../../shared/chores.ts';
import type { Entry } from '../../../shared/chores.ts';
import { locale } from '../../../shared/i18n.ts';
import { post } from '../lib/api.ts';
import { useCountdowns, useSleeps } from '../lib/countdowns.ts';
import { useLive } from '../lib/live.ts';
import { CountdownCard } from '../board/Countdown.tsx';
import { RANK } from '../lib/who.ts';
import type { Who } from '../lib/who.ts';
import { Btn } from '../ui/bits.tsx';
import { Page } from '../ui/Page.tsx';
import { ChoresEditor } from './ChoresEditor.tsx';
import { Routines } from './Routines.tsx';
import { RunningTimers } from '../ui/TimerRing.tsx';
import { clipSrc } from '../board/clip.ts';
import { useKids } from '../board/draw/KidsPack.tsx';
import { later } from '../lib/later.tsx';
// only a kid's tablet makes a sticker here: downloaded when it does (a wall shows chores too)
const StickerMaker = later(() => import('../board/draw/StickerMaker.tsx').then(m => m.StickerMaker));
import { navigate } from '../lib/nav.ts';
import { kidOf } from '../lib/who.ts';
import './chores.css';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// -------------------------- //
// | Daily, weekly, monthly | //
// -------------------------- //
const TABS: [Every, string][] = [
  ['day', 'Today'],
  ['week', 'This week'],
  ['month', 'This month']
];

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ---------------------- //
// | What's on the page | //
// ---------------------- //
// on the page's lists: routine steps are in their routines, above the lists
const listed = (d: ChoresView, every: Every) => entries(d, every).filter(en => !en.c.routine);

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------- //
// | The chores page | //
// ------------------- //
// Ticking off (by whoever may), the week's stars, and the way back to the   //
// board: the ← button, a swipe, or a minute untouched when it was opened    //
// from the board.                                                           //
export function Chores({ who }: { who: Who | null }) {
  const live = useLive<ChoresView>('api/chores', ['chores']);
  const d = live.data;
  // a kid's tablet: the next countdown, big, with its paper chain
  const next = useCountdowns()[0];
  const sleeps = useSleeps();
  // Home Assistant's to-do lists (the app): asked again every minute, as they change there too
  const haLive = useLive<HaTodoView>('api/chores/ha', ['chores']);
  const haLists = d?.mine ? [] : haLive.data?.lists || [];
  const haReload = haLive.reload;
  useEffect(() => {
    const t = setInterval(haReload, 60e3);
    return () => clearInterval(t);
  }, [haReload]);
  const [tab, setTab] = useState<Every>('day');
  const [chart, setChart] = useState(false);
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState('');
  const editor = (who?.rank || 0) >= RANK.editor;
  const shell = useShell(); // the wall has no bar: it gets a way back of its own
  useEffect(() => {
    document.body.classList.add('chorespage');
    return () => document.body.classList.remove('chorespage');
  }, []);
  // opened by a swipe on the board: 📅 Calendar goes back (a swipe too, and 2 quiet minutes: swipePages.ts)
  const back = useMemo(swipedFrom, []);
  const goBack = () => backToBoard();

  const names = useMemo(() => Object.fromEntries((d?.people || []).map((p: Person) => [p.id, p.name])), [d]);
  const order = useMemo(() => Object.fromEntries((d?.people || []).map((p: Person, i: number) => [p.id, i])), [d]);
  const have = d ? TABS.filter(([t]) => listed(d, t).length) : [];
  const shown = have.some(([t]) => t === tab) ? tab : have[0]?.[0] || 'day';
  // ------------------------ //
  // | Who may tick it here | //
  // ------------------------ //
  // Who may tick it here: signed-in people and family screens, anyone's; a  //
  // kid's tablet, their own; the wall, none                                 //
  const can = (en: Entry) => (who?.rank || 0) >= RANK.family || (!!d?.mine && en.who.includes(d.mine));

  async function haTick(list: string, uid: string, done: boolean) {
    if ((who?.rank || 0) < RANK.family) return;
    setErr('');
    try {
      haLive.set(await post<HaTodoView>('api/chores/ha-check', { list, uid, done }));
    } catch (e) {
      setErr((e as Error).message);
      haLive.reload();
    }
  }

  async function tick(en: Entry) {
    if (!d || !can(en)) return;
    const full = en.done >= en.c.times;
    setErr('');
    try {
      const v = await post<ChoresView>('api/chores/check', { id: en.c.id, undo: full, person: en.person });
      live.set({ ...v, mine: d.mine });
    } catch (e) {
      setErr((e as Error).message);
      live.reload();
    }
  }

  // a column per person, and one per group that shares a chore ("Dad & Mom")
  const groups = useMemo(() => {
    if (!d) return [];
    const map = new Map<string, { who: string[]; list: Entry[] }>();
    for (const en of listed(d, shown)) {
      const w = [...en.who].sort((a, b) => order[a] - order[b]);
      const k = w.join(',');
      if (!map.has(k)) map.set(k, { who: w, list: [] });
      map.get(k)!.list.push(en);
    }
    return [...map.values()].sort((a, b) => order[a.who[0]] - order[b.who[0]] || a.who.length - b.who.length);
  }, [d, shown, order]);
  const heading = (g: { who: string[] }) =>
    d?.mine && g.who.length === 1
      ? d.mine === g.who[0]
        ? 'Just me'
        : names[g.who[0]]
      : d?.mine
        ? 'With ' +
          g.who
            .filter(id => id !== d.mine)
            .map(id => names[id])
            .join(' & ')
        : g.who.map(id => names[id]).join(' & ');

  // a kid's tablet, while Kids' stickers are on: 📷 a sticker from a drawing (waits for a grown-up), and theirs
  const kids = useKids();
  const [making, setMaking] = useState(false);
  const kid = (kidOf(who) && d?.mine && names[d.mine]) || null;
  const stickers = !!kid && !!kids.data?.on;
  const title = d?.mine && names[d.mine] ? `${names[d.mine]}’s chores` : 'Chores';
  return (
    <Page
      id="chores"
      title={title}
      who={who}
      onClose={back ? goBack : undefined}
      tools={
        <>
          {editor && (
            <Btn id="chEdit" onClick={() => setEditing(true)}>
              ✎ Change the list
            </Btn>
          )}
          {stickers && (
            <>
              <Btn id="chSticker" onClick={() => setMaking(true)}>
                📷 Make a sticker
              </Btn>
              <Btn id="chMine" onClick={() => navigate('stickers')}>
                🖍️ My stickers
              </Btn>
            </>
          )}
          {back && shell.kind === 'none' && (
            <Btn id="chBack" onClick={goBack}>
              📅 Calendar
            </Btn>
          )}
        </>
      }
    >
      {d?.mine && next && (
        <div className="chcd">
          <CountdownCard c={next} sleeps={sleeps} chain />
        </div>
      )}
      {making && kid && (
        <StickerMaker kid={kid} bg={0} onClose={() => setMaking(false)} onDone={() => setMaking(false)} />
      )}
      {d?.mine && <RunningTimers />}
      {d && <Routines d={d} can={can} tick={tick} big={!!d.mine} />}
      {d && have.length > 0 && (
        <div className="chtabs" id="chTabs">
          {have.map(([t, label]) => {
            const left = listed(d, t).filter(en => en.done < en.c.times).length;
            return (
              <button
                key={t}
                type="button"
                className={t === shown && !chart ? 'on' : ''}
                onClick={() => (setTab(t), setChart(false))}
              >
                {label}
                <small>{left ? `${left} to do` : 'all done ✓'}</small>
              </button>
            );
          })}
          {listed(d, 'day').length > 0 && (
            <button id="chChartBtn" type="button" className={chart ? 'on' : ''} onClick={() => setChart(true)}>
              📋 Chart
            </button>
          )}
        </div>
      )}
      <div className="err">{err || (live.error && live.error.message)}</div>
      {d && !d.chores.length && !haLists.length && (
        <div className="empty">
          {editor
            ? 'No chores yet — tap “✎ Change the list” to add them (or start from an example).'
            : 'No chores yet. Someone signed in can add them.'}
        </div>
      )}
      {chart && d && listed(d, 'day').length > 0 && <ChoreChart d={d} names={names} can={can} tick={tick} />}
      <div id="chCols" hidden={chart}>
        {groups.map(g => {
          const done = g.list.filter(en => en.done >= en.c.times).length;
          return (
            <div className="chcol section" key={g.who.join(',')}>
              <h3>
                {heading(g)}
                <small>
                  {done} / {g.list.length}
                </small>
              </h3>
              {g.list.map(en => {
                const c = en.c;
                const full = en.done >= c.times;
                return (
                  <button
                    key={c.id + (en.person || '')}
                    type="button"
                    className={'check chitem' + (full ? ' done' : '') + (can(en) ? ' can' : '')}
                    aria-pressed={full}
                    disabled={!can(en)}
                    title={full && 'by' in c && c.by ? `Done (${c.by})` : undefined}
                    onClick={() => tick(en)}
                  >
                    <span className="box chbox" aria-hidden="true">
                      {full ? '✓' : ''}
                    </span>
                    {c.icon && <img className="chpic" alt="" src={clipSrc(c.icon)} />}
                    <span className="t ct">
                      <span translate="no">{c.title}</span>
                      {c.times > 1 && (
                        <span className="cn">
                          {' '}
                          {en.done} of {c.times}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      {haLists.length > 0 && (
        <div id="chHa" className="chha">
          {haLists.map(l => {
            const items = [...l.items].sort((a, b) => Number(a.done) - Number(b.done));
            const canHa = (who?.rank || 0) >= RANK.family;
            return (
              <div className="chcol section" key={l.id}>
                <h3>
                  🏠 {l.name}
                  <small>
                    {l.items.filter(i => i.done).length} / {l.items.length}
                  </small>
                </h3>
                {l.problem && <div className="err">{l.problem}</div>}
                {!items.length && !l.problem && <div className="dim">Nothing on it</div>}
                {items.map(i => (
                  <button
                    key={i.uid}
                    type="button"
                    className={'check chitem' + (i.done ? ' done' : '') + (canHa ? ' can' : '')}
                    aria-pressed={i.done}
                    disabled={!canHa}
                    onClick={() => haTick(l.id, i.uid, !i.done)}
                  >
                    <span className="box chbox" aria-hidden="true">
                      {i.done ? '✓' : ''}
                    </span>
                    <span className="t ct">{i.title}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}
      {editing && d && (
        <ChoresEditor
          data={{ people: d.people, chores: d.chores as Chore[] }}
          onClose={() => setEditing(false)}
          onSaved={v => live.set({ ...v, mine: d.mine })}
        />
      )}
    </Page>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------- //
// | The chore chart | //
// ------------------- //
// The week's daily chores like the paper one on the fridge: each person     //
// down the side, the days across, a ✓ for each day one was done. Today's    //
// boxes tick; a chore they take turns at only has a box on that person's    //
// days.                                                                     //
function ChoreChart(p: {
  d: ChoresView;
  names: Record<string, string>;
  can: (en: Entry) => boolean;
  tick: (en: Entry) => void;
}) {
  const { d, names } = p;
  const start = Date.parse(d.periods.week + 'T00:00:00Z');
  const days = Array.from({ length: 7 }, (_, i) => new Date(start + i * 864e5).toISOString().slice(0, 10));
  const today = d.periods.day;
  const daily = d.chores.filter(c => c.every === 'day' && !c.routine);
  const rows = d.people
    .filter(pp => !d.mine || pp.id === d.mine)
    .map(pp => ({ pp, list: daily.filter(c => (c.everyone || c.who).includes(pp.id)) }))
    .filter(r => r.list.length);
  // whether it's theirs that day: a chore they take turns at, only on their turn
  const theirs = (c: ChoreProgress, id: string, day: string) =>
    !c.rotate || whoseTurn({ ...c, who: c.everyone || c.who }, day) === id;
  // today's box: the same tick as the lists (an "each" chore, theirs)
  const entry = (c: ChoreProgress, id: string): Entry | undefined =>
    entries(d, 'day').find(en => en.c.id === c.id && (!en.person || en.person === id));
  return (
    <div id="choreChart" className="section chchart">
      <table>
        <thead>
          <tr>
            <th />
            {days.map(day => (
              <th key={day} className={day === today ? 'today' : ''}>
                {new Date(day + 'T12:00:00Z').toLocaleDateString(locale() || 'en-US', {
                  weekday: 'short',
                  timeZone: 'UTC'
                })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ pp, list }) => [
            <tr key={pp.id} className="chwho">
              <th colSpan={8} style={{ color: colorOf(d.people, pp.id) }} translate="no">
                {names[pp.id]}
              </th>
            </tr>,
            ...list.map(c => (
              <tr key={pp.id + c.id}>
                <th className="chrow">
                  {c.icon && <img className="chpic" alt="" src={clipSrc(c.icon)} />}
                  <span translate="no">{c.title}</span>
                  {c.rotate && <span title="Taking turns"> 🔄</span>}
                </th>
                {days.map(day => {
                  if (!theirs(c, pp.id, day)) return <td key={day} className="off" />;
                  const done = (d.chart?.[pp.id + ':' + c.id] || []).includes(day);
                  const en = day === today ? entry(c, pp.id) : undefined;
                  return (
                    <td key={day} className={day === today ? 'today' : ''}>
                      <button
                        type="button"
                        className={'chcell' + (done ? ' done' : '')}
                        aria-pressed={done}
                        aria-label={`${c.title}, ${names[pp.id]}, ${day}`}
                        disabled={!en || !p.can(en)}
                        onClick={() => en && p.tick(en)}
                      >
                        {done ? '✓' : ''}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))
          ])}
        </tbody>
      </table>
    </div>
  );
}
