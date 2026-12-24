/*
===============================================================================
 Family Chalk Planner | Screens | Pages | Timers.tsx
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Colby Way, Claude
 Created:   2026-11-07
 Updated:   2026-12-23

 Purpose:
     Timers (from Colby Way's board): several at once, shared by every
     screen. When one ends, the screens chosen for it (here: "Say it out
     loud on this screen") say its name. A practice timer is a kid's
     ("Piano, 20 min"): when it runs out, a piece goes in their jar.

 Used by:
     web/src/App.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 0.13.0    2026-11-07   joshua    The new screens (React + TypeScript): meal
                        colby     plan, reminders, timers, pantry, jars and
                        claude    chores.

 1.2.0    2026-11-21   joshua    "Discard your changes?" when it's closed
                        claude    with changes.
                                  The timers' names stay as typed in another
                                  language.

 1.4.0     2026-11-28   joshua    A timer can count to a clock time; each
                        claude    shows as a ring of chalk that shrinks.

                                  A timer starts from this moment's time, even
                                  after a while with nothing running.

 1.7.0     2026-12-23   joshua    ⏲️ A practice timer, for a kid's jar.
                        claude
===============================================================================
*/

import { useState } from 'react';
import type { Jar, Timer } from '../../../shared/lists.ts';
import { useLive } from '../lib/live.ts';
import { fmtLeft, left, say, setSpeaksHere, speaksHere, useTimers } from '../lib/timers.ts';
import { RANK } from '../lib/who.ts';
import type { Who } from '../lib/who.ts';
import { Btn, Field, Segs } from '../ui/bits.tsx';
import { TimerRing } from '../ui/TimerRing.tsx';
import { Page } from '../ui/Page.tsx';
import { Sheet, useChanged } from '../ui/Sheet.tsx';
import './lists.css';

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------- //
// | Quick times | //
// --------------- //
const QUICK = [1, 3, 5, 10, 15, 20, 30, 45, 60];

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// ------------------- //
// | The timers page | //
// ------------------- //
export function Timers({ who }: { who: Who | null }) {
  const { timers, now, clock, change, remove, loaded } = useTimers();
  const [adding, setAdding] = useState(false);
  const [speak, setSpeak] = useState(speaksHere());
  const [err, setErr] = useState('');
  const can = (who?.rank || 0) >= RANK.family;
  const jarsLive = useLive<Jar[]>('api/jars', ['jars']).data || [];
  const jarName = (kid: string) => jarsLive.find(j => j.who === kid)?.name || '';
  const act = (p: Promise<unknown>) =>
    p.then(
      () => setErr(''),
      e => setErr((e as Error).message)
    );
  const start = (t: Timer) =>
    act(
      change({ ...t, state: 'running', endsAt: clock() + (t.state === 'paused' ? t.left || t.duration : t.duration) })
    );
  return (
    <Page
      id="timers"
      title="Timers"
      who={who}
      tools={
        can && (
          <Btn kind="go" onClick={() => setAdding(true)}>
            + Timer
          </Btn>
        )
      }
    >
      <div className="err">{err}</div>
      {loaded && !timers.length && <div className="empty">No timers running{can ? ' — tap + Timer.' : '.'}</div>}
      <div className="daygrid">
        {timers.map(t => {
          const ms = left(t, now);
          return (
            <section className={'section timer ' + t.state} key={t.id}>
              <h3 translate="no">{t.name}</h3>
              {t.kid && <div className="dim">🫙 {jarName(t.kid)}</div>}
              <div className="row trow">
                <TimerRing t={t} now={now} size={84} label={false} />
                <div className="tleft chalk" aria-live={t.state === 'done' ? 'assertive' : 'off'}>
                  {t.state === 'done' ? 'Done!' : fmtLeft(ms)}
                </div>
              </div>
              {can && (
                <div className="segs">
                  {t.state === 'running' && (
                    <Btn onClick={() => act(change({ ...t, state: 'paused', left: ms }))}>Pause</Btn>
                  )}
                  {t.state === 'paused' && (
                    <Btn kind="go" onClick={() => start(t)}>
                      Go on
                    </Btn>
                  )}
                  {t.state !== 'running' && <Btn onClick={() => start({ ...t, state: 'done' })}>Again</Btn>}
                  <Btn onClick={() => act(remove(t.id))}>{t.state === 'done' ? 'Clear' : 'Stop'}</Btn>
                </div>
              )}
            </section>
          );
        })}
      </div>
      <label className="check" style={{ marginTop: 20 }}>
        <input
          type="checkbox"
          checked={speak}
          onChange={e => {
            setSpeaksHere(e.target.checked);
            setSpeak(e.target.checked);
            if (e.target.checked) say('This screen will say when a timer is done');
          }}
        />
        <span className="t">Say it out loud on this screen when a timer is done</span>
      </label>
      {adding && (
        <NewTimer
          onClose={() => setAdding(false)}
          onStart={(name, minutes, until, kid) => {
            const at = clock(); // (this moment: the page may have been open a while with nothing running)
            const duration = until ? msUntil(until, at) : Math.round(minutes * 60000);
            act(change({ name, duration, state: 'running', endsAt: at + duration, ...(kid ? { kid } : {}) }));
            setAdding(false);
          }}
        />
      )}
    </Page>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
// --------------- //
// | A new timer | //
// --------------- //
// For a number of minutes, or until a time ("until we leave at 8:15": the   //
// next 8:15 on this screen's clock)                                         //
export function msUntil(hm: string, now: number) {
  const [h, m] = hm.split(':').map(Number);
  const at = new Date(now);
  at.setHours(h, m, 0, 0);
  if (at.getTime() <= now) at.setDate(at.getDate() + 1);
  return at.getTime() - now;
}
function NewTimer({
  onClose,
  onStart
}: {
  onClose: () => void;
  onStart: (name: string, minutes: number, until?: string, kid?: string) => void;
}) {
  const [name, setName] = useState('');
  // ⏲️ practice: the kids with a jar of their own; running out puts a piece in it
  const jars = (useLive<Jar[]>('api/jars', ['jars']).data || []).filter(j => j.who);
  const [kid, setKid] = useState('');
  const [min, setMin] = useState(10);
  const [mode, setMode] = useState<'for' | 'until'>('for');
  const [until, setUntil] = useState('');
  const changed = useChanged({ name, min, until }); // (✕ with changes: "Discard your changes?")
  return (
    <Sheet title="A new timer" onClose={onClose} dirty={changed}>
      <form
        onSubmit={e => {
          e.preventDefault();
          if (mode === 'until' && !until) return;
          onStart(name.trim() || 'Timer', min, mode === 'until' ? until : undefined, kid || undefined);
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <Field
          label="What for"
          value={name}
          maxLength={60}
          placeholder="Pasta"
          onChange={e => setName(e.target.value)}
        />
        {jars.length > 0 && (
          <Segs
            label="Whose practice"
            value={kid}
            options={[['', 'Nobody’s'], ...jars.map(j => [j.who!, '🫙 ' + j.name] as [string, string])]}
            onChange={setKid}
          />
        )}
        <Segs
          label="How long"
          value={mode}
          options={[
            ['for', 'For some minutes'],
            ['until', 'Until a time']
          ]}
          onChange={setMode}
        />
        {mode === 'for' ? (
          <>
            <div className="segs" aria-label="Minutes">
              {QUICK.map(m => (
                <button key={m} type="button" className={'seg' + (m === min ? ' on' : '')} onClick={() => setMin(m)}>
                  {m < 60 ? `${m} min` : '1 hour'}
                </button>
              ))}
            </div>
            <Field
              label="Minutes"
              type="number"
              min={1}
              max={1440}
              value={min}
              onChange={e => setMin(Math.max(1, +e.target.value || 1))}
            />
          </>
        ) : (
          <Field
            label="Until"
            id="tUntil"
            type="time"
            required
            value={until}
            onChange={e => setUntil(e.target.value)}
          />
        )}
        <div className="actions">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn kind="go" type="submit">
            Start
          </Btn>
        </div>
      </form>
    </Sheet>
  );
}

// ::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::: //
