/*
===============================================================================
 Family Chalk Planner | Server | notify.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🙋 Home Assistant notifications, for whoever is taking what. Each
     grown-up picked in the admin console (⚙️ Board) has a notify service
     (their phone's Home Assistant app). Given an event by someone else,
     they get a message; once a day, at the hour picked (6pm unless
     changed), each one gets what's theirs tomorrow. Nothing goes out
     between 9 at night and 7 in the morning: it waits until 7. Messages are
     in the board's language.

 Routes:
     GET    /api/board-settings/ha-notify

 Used by:
     server/main.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import type { Express } from 'express';
import { takerOf } from '../shared/taking.ts';
import type { Keyed, Taker } from '../shared/taking.ts';
import type { BoardEvent } from './calendar/ical.ts';
import { addDays } from './dates.ts';
import type { HomeAssistant } from './homeassistant.ts';

export interface NotifyRule {
  person: string;
  service: string; // notify.<this>
}
export interface Given {
  who: string;
  by: string | null;
  title: string;
  date: string;
  every: boolean;
}
type Ev = Pick<BoardEvent, 'title' | 'start' | 'end' | 'allDay'> & Keyed & { time?: string | null };
const quiet = (h: number) => h >= 21 || h < 7; // 9 at night to 7 in the morning
// the messages in Spanish (the board's dictionary is the screens'; these go out from the board itself)
const ES: Record<string, string> = {
  '{0} gave you {1}': '{0} te dio {1}',
  'You were given {0}': 'Te dieron {0}',
  '{0}, every time': '{0}, cada vez',
  '{0} on {1}': '{0} el {1}',
  'Tomorrow: {0}': 'Mañana: {0}'
};

export function setup({
  app,
  ha,
  rules,
  at,
  lang,
  zoned,
  eventsForMonth,
  takers,
  people,
  log = console,
  everyMs = 60e3
}: {
  app: Express;
  ha: Pick<HomeAssistant, 'service' | 'notifyServices'> | null;
  rules: NotifyRule[];
  at: string; // 'HH:MM' for tomorrow's, or 'off'
  lang: string; // the board's language
  zoned: (d: Date) => { h: number; mi: number; dateStr: string }; // the board's clock (server/dates.ts)
  eventsForMonth: (ym: string) => Promise<Ev[]>;
  takers: () => Record<string, Taker>;
  people: () => { id: string; name: string; kid: number }[]; // the family list (server/taking.ts)
  log?: Pick<Console, 'log'>;
  everyMs?: number; // 0: no timer (tests call tick)
}) {
  // the message in the board's language, with {0} for the names
  const say = (en: string, ...a: string[]) =>
    ((lang === 'es' && ES[en]) || en).replace(/\{(\d)\}/g, (_, n) => a[+n] ?? '');
  const held: { service: string; message: string }[] = []; // shortcut: kept in memory, lost if the board restarts overnight
  let lastTomorrow = '';

  const send = async (person: string, message: string) => {
    const r = rules.find(x => x.person === person);
    if (!ha || !r) return;
    if (quiet(zoned(new Date()).h)) return void held.push({ service: r.service, message });
    try {
      await ha.service('notify', r.service, { title: 'Family Chalk Planner', message });
    } catch (e) {
      log.log(`Chalk Planner: a notification to ${r.service}: ${(e as Error).message}`);
    }
  };

  // given an event by someone else (not one they took themselves)
  async function given(g: Given) {
    if (!g.who || g.who === g.by) return;
    const by = g.by && people().find(p => p.id === g.by)?.name;
    // the day as people say it: "Wednesday, March 10" ("miércoles, 10 de marzo")
    const day = g.date
      ? new Date(g.date + 'T12:00:00Z').toLocaleDateString(lang, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          timeZone: 'UTC'
        })
      : '';
    const what = g.every ? say('{0}, every time', g.title) : day ? say('{0} on {1}', g.title, day) : g.title;
    await send(g.who, by ? say('{0} gave you {1}', by, what) : say('You were given {0}', what));
  }

  // every minute: what was held overnight, and tomorrow's at its hour
  async function tick() {
    const now = zoned(new Date());
    if (quiet(now.h)) return;
    for (const m of held.splice(0)) await send(rules.find(r => r.service === m.service)!.person, m.message);
    const hhmm = `${String(now.h).padStart(2, '0')}:${String(now.mi).padStart(2, '0')}`;
    if (at === 'off' || hhmm < at || lastTomorrow === now.dateStr || !rules.length) return;
    lastTomorrow = now.dateStr;
    const day = addDays(now.dateStr, 1);
    let events: Ev[];
    try {
      events = (await eventsForMonth(day.slice(0, 7))).filter(e => e.start <= day && e.end >= day);
    } catch (e) {
      return log.log(`Chalk Planner: tomorrow's notifications: ${(e as Error).message}`);
    }
    const t = takers();
    for (const r of rules) {
      const mine = events.filter(e => takerOf(t, e) === r.person);
      if (mine.length)
        await send(r.person, say('Tomorrow: {0}', mine.map(e => (e.time ? e.time + ' ' : '') + e.title).join(' · ')));
    }
  }
  if (everyMs) setInterval(() => void tick(), everyMs).unref?.();

  // ⚙️ Board: the notify services Home Assistant has (each phone with its app is one)
  app.get('/api/board-settings/ha-notify', async (_req, res) => {
    if (!ha) return res.status(404).json({ error: 'Connect Home Assistant first' });
    try {
      res.set('Cache-Control', 'no-store').json({
        services: await ha.notifyServices(),
        people: people()
          .filter(p => !p.kid)
          .map(p => ({ id: p.id, name: p.name })) // the grown-ups, to give a phone each
      });
    } catch (e) {
      res.status(502).json({ error: 'Home Assistant didn’t answer: ' + (e as Error).message });
    }
  });
  return { given, tick };
}
