/*
===============================================================================
 Family Chalk Planner | Screens | Board | MinimalPanel.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-15
 Updated:   2026-12-24

 Purpose:
     ▤ Minimal (an idea from Jon Schiavi): what's under the month on a
     small tablet standing up, or beside it sideways, in the board's own
     chalk: today and tomorrow, today's chores to tick off, and tonight's
     and tomorrow's dinner. On a phone, the List: today and the next two
     weeks' days that have something, a day at a time. A tap on an event
     changes it; a tap on a day opens it, as on the month.

 Used by:
     web/src/board/Board.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.6.0    2026-12-15   joshua    New file.
                        claude

 1.7.0     2026-12-23   joshua    🙋 Faces on events, and a swipe to give one
                        claude    out; ⚠️ clashes.

 1.7.0     2026-12-23   joshua    📋 Mine | Everyone on a phone's List.
                        claude
 1.7.0     2026-12-24   joshua    The chores counted from shared/chores.ts, so
                        claude    the wall doesn't download the chores page to
                                  start.
===============================================================================
*/

// 📋 Mine: loaded once it's picked (the wall never needs it)
const RundownList = lazy(() => import('../pages/Rundown.tsx').then(m => ({ default: m.RundownList })));
import { lazy, Suspense, useRef, useState } from 'react';
import { ClashMark, FaceDot, TakeSheet, useTaking } from './Taking.tsx';
import type { ChoresView } from '../../../shared/chores.ts';
import { locale } from '../../../shared/i18n.ts';
import type { Meals } from '../../../shared/lists.ts';
import { post } from '../lib/api.ts';
import { useLive } from '../lib/live.ts';
import { entries } from '../../../shared/chores.ts';
import { readable } from './color.ts';
import { addDays } from './Month.tsx';
import type { BoardEvent } from './Month.tsx';
import './minimal.css';

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const dow = (ds: string) => new Date(ds + 'T12:00:00Z').getUTCDay();
// a day's events: the all-day ones first, then by time
export const eventsOn = (events: BoardEvent[], ds: string) =>
  events
    .filter(e => e.start <= ds && ds <= e.end && !e.lunch)
    .sort((a, b) => Number(!a.allDay) - Number(!b.allDay) || (a.hm || '').localeCompare(b.hm || ''));

type Props = {
  taking?: ReturnType<typeof useTaking>; // 🙋 (one lookup for the whole list)
  events: BoardEvent[];
  today: string;
  bg: number; // the board's background, for readable colors
  onEvent?: (ev: BoardEvent) => void;
  onDay?: (ds: string) => void;
};

function DayList({ ds, label, p }: { ds: string; label: string; p: Props }) {
  const list = eventsOn(p.events, ds);
  // 🙋 a swipe to the left on an event: who's taking it (its card has the button too)
  const [take, setTake] = useState<BoardEvent | null>(null);
  const swipe = useRef<{ x: number; y: number; done?: boolean } | null>(null);
  const can = (e: BoardEvent) => !!(p.taking?.canGive && e.uid);
  const clash = p.taking?.clashIn(list);
  return (
    <section className="mday">
      <h3 className="chalk" onClick={p.onDay && (() => p.onDay!(ds))}>
        {label}
      </h3>
      {!list.length && <div className="dim">Nothing planned</div>}
      <ul>
        {list.map((e, i) => {
          const c = e.color || e.calColor;
          return (
            <li
              key={i}
              onPointerDown={ev => (swipe.current = { x: ev.clientX, y: ev.clientY })}
              onPointerUp={ev => {
                const s = swipe.current;
                if (s && can(e) && s.x - ev.clientX > 50 && Math.abs(ev.clientY - s.y) < 30) {
                  ev.stopPropagation(); // the event's, not a swipe to the next page
                  s.done = true;
                  setTake(e);
                }
              }}
              onClick={() => {
                if (swipe.current?.done) return void (swipe.current = null); // (that was a swipe)
                p.onEvent?.(e);
              }}
            >
              <span className="mt">{e.allDay || e.holiday ? '' : e.time}</span>
              <span className="mdot" style={{ background: c ? readable(c, p.bg) : 'currentColor' }} />
              <span className="mtt" translate={e.holiday ? undefined : 'no'}>
                {e.holiday ? `${e.icon} ${e.title}` : e.title}
              </span>
              {p.taking && <FaceDot face={p.taking.faceOf(e)} />}
              {clash && <ClashMark on={clash(e)} />}
            </li>
          );
        })}
      </ul>
      {take && <TakeSheet ev={take} title={take.title} onClose={() => setTake(null)} />}
    </section>
  );
}

// the panel under (or beside) the month
export function MinimalPanel(p0: Props) {
  const p = { ...p0, taking: useTaking() };
  const chores = useLive<ChoresView>('api/chores', ['chores']);
  const meals = useLive<Meals>('api/meals', ['meals']).data?.items || [];
  const d = chores.data;
  const todo = d ? entries(d, 'day').filter(en => !en.c.routine) : [];
  const names = Object.fromEntries((d?.people || []).map(x => [x.id, x.name]));
  const done = todo.filter(en => en.done >= en.c.times).length;
  const tomorrow = addDays(p.today, 1);
  const dinner = [p.today, tomorrow].map(ds => ({
    ds,
    t: meals.filter(m => m.day === DAYS[dow(ds)]).map(m => m.t)
  }));
  const tick = async (en: (typeof todo)[number]) => {
    const v = await post<ChoresView>('api/chores/check', {
      id: en.c.id,
      undo: en.done >= en.c.times,
      person: en.person
    }).catch(() => null);
    if (v) chores.set({ ...v, mine: d?.mine ?? null });
  };
  return (
    <div className="minipanel" id="miniPanel">
      <div className="mcol">
        <DayList ds={p.today} label="Today" p={p} />
        <DayList ds={tomorrow} label="Tomorrow" p={p} />
      </div>
      {(todo.length > 0 || dinner.some(x => x.t.length)) && (
        <div className="mcol">
          {todo.length > 0 && (
            <section className="mchores">
              <h3 className="chalk">
                Chores{' '}
                <small>
                  {done} of {todo.length}
                </small>
              </h3>
              {todo.map(en => {
                const full = en.done >= en.c.times;
                return (
                  <button
                    key={en.c.id + (en.person || '')}
                    type="button"
                    className={'mcheck' + (full ? ' done' : '')}
                    aria-pressed={full}
                    onClick={() => void tick(en)}
                  >
                    <span className="box" aria-hidden="true">
                      {full ? '✓' : ''}
                    </span>
                    <span translate="no">
                      {en.c.title} · {en.who.map(id => names[id]).join(' & ')}
                    </span>
                  </button>
                );
              })}
            </section>
          )}
          {dinner.some(x => x.t.length) && (
            <section className="mmeals">
              <h3 className="chalk">Meals</h3>
              {dinner.map(x => (
                <div key={x.ds} className="mmeal">
                  <span className="mt">
                    {new Date(x.ds + 'T12:00:00Z').toLocaleDateString(locale() || 'en-US', {
                      weekday: 'short',
                      timeZone: 'UTC'
                    })}
                  </span>
                  <span translate="no">{x.t.join(', ') || '—'}</span>
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

// the phone's List: today, then the next 14 days that have something
export function Agenda(p1: Props) {
  const p0 = { ...p1, taking: useTaking() };
  // (the month's grid ends with its last week: the next month's, for the days after)
  const next = addDays(p0.today.slice(0, 8) + '28', 7).slice(0, 7);
  const more = useLive<{ events?: BoardEvent[] }>('api/month?ym=' + next, ['calendar']).data?.events || [];
  const seen = new Set(p0.events.map(e => [e.ref?.href, e.title, e.start, e.time].join('|')));
  const p = {
    ...p0,
    events: [...p0.events, ...more.filter(e => !seen.has([e.ref?.href, e.title, e.start, e.time].join('|')))]
  };
  const days = Array.from({ length: 15 }, (_, i) => addDays(p.today, i)).filter(
    (ds, i) => i === 0 || eventsOn(p.events, ds).length
  );
  const label = (ds: string, i: number) =>
    i === 0
      ? 'Today'
      : ds === addDays(p.today, 1)
        ? 'Tomorrow'
        : new Date(ds + 'T12:00:00Z').toLocaleDateString(locale() || 'en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC'
          });
  // 📋 Mine: the rundown of whoever is signed in (once they've said who they are)
  const me = p0.taking.me;
  const [mine, setMine] = useState(() => localStorage.getItem('chalk.listMine') === '1');
  const pickMine = (v: boolean) => {
    setMine(v);
    localStorage.setItem('chalk.listMine', v ? '1' : '0');
  };
  return (
    <div className="agenda" id="agenda">
      {me && (
        <div className="segs" role="radiogroup" aria-label="Whose">
          {[true, false].map(v => (
            <button
              key={String(v)}
              type="button"
              role="radio"
              aria-checked={v === mine}
              className={'seg' + (v === mine ? ' on' : '')}
              onClick={() => pickMine(v)}
            >
              {v ? 'Mine' : 'Everyone'}
            </button>
          ))}
        </div>
      )}
      {me && mine ? (
        <Suspense fallback={null}>
          <RundownList person={me} events={p.events} today={p.today} />
        </Suspense>
      ) : (
        days.map((ds, i) => <DayList key={ds} ds={ds} label={label(ds, i)} p={p} />)
      )}
    </div>
  );
}
