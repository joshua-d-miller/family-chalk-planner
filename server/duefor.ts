/*
===============================================================================
 Family Chalk Planner | Server | duefor.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     🦷 Due for: check-ups that come round (the dentist every 6 months, a
     haircut every 6 weeks). Each has how often and the words that find it
     on the calendar ("dentist, dental"). When nothing on the calendar
     matches it in that time, back or ahead, it's due: a line in Reminders
     says so. Nothing is booked by itself.

 Routes:
     GET    /api/duefor
     POST   /api/duefor
     POST   /api/duefor/delete

 Used by:
     server/main.ts, demo/board.ts
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

import crypto from 'node:crypto';
import type { Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { addDays } from './dates.ts';

export interface DueFor {
  id: string;
  title: string;
  words: string[]; // any of them in an event's name finds it
  every: number;
  unit: 'weeks' | 'months';
}
const MAX = { items: 20, every: { weeks: 52, months: 12 } };
const clean = (v: unknown, n: number) =>
  String(v ?? '')
    .replace(/[\r\n<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);

// the same day, n months on (or back); the 31st of a short month is its last day
function addMonths(d: string, n: number): string {
  const [y, m, day] = d.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), Math.min(day, last))).toISOString().slice(0, 10);
}
const back = (it: Pick<DueFor, 'every' | 'unit'>, today: string, sign = -1) =>
  it.unit === 'weeks' ? addDays(today, sign * it.every * 7) : addMonths(today, sign * it.every);

// due: nothing matching it since one period ago, and nothing booked ahead
export function dueOf(it: DueFor, events: { title: string; start: string }[], today: string) {
  const words = it.words.map(w => w.toLowerCase());
  const hits = events
    .filter(e => words.some(w => e.title.toLowerCase().includes(w)))
    .map(e => e.start)
    .sort();
  const last = hits.filter(d => d <= today).pop() || null;
  const next = hits.find(d => d > today) || null;
  return { last, next, due: !next && (!last || last < back(it, today)) };
}

export function setup({
  app,
  db,
  today,
  eventsForMonth,
  broadcast,
  log = console
}: {
  app: Express;
  db: DatabaseSync;
  today: () => string;
  eventsForMonth: (ym: string) => Promise<{ title: string; start: string }[]>;
  broadcast: (event: string, data: unknown) => void;
  log?: Pick<Console, 'log'>;
}) {
  const q = {
    all: db.prepare('SELECT id, title, words, every, unit FROM duefor ORDER BY rowid'),
    put: db.prepare(
      'INSERT INTO duefor (id, title, words, every, unit) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET title = excluded.title, words = excluded.words, every = excluded.every, unit = excluded.unit'
    ),
    del: db.prepare('DELETE FROM duefor WHERE id = ?')
  };
  const items = () =>
    (q.all.all() as (Omit<DueFor, 'words'> & { words: string })[]).map(r => ({ ...r, words: JSON.parse(r.words) }));

  // the calendar over the longest time any of them looks (back and ahead), kept 10 minutes or until it changes
  let kept: { key: string; at: number; events: { title: string; start: string }[] } | null = null;
  async function eventsAround(list: DueFor[], day: string) {
    const from = list.map(it => back(it, day)).sort()[0];
    const to = list
      .map(it => back(it, day, 1))
      .sort()
      .pop()!;
    const key = `${from}|${to}`;
    if (kept && kept.key === key && Date.now() - kept.at < 10 * 60e3) return kept.events;
    const months: string[] = [];
    for (let m = from.slice(0, 7); m <= to.slice(0, 7); m = addMonths(m + '-01', 1).slice(0, 7)) months.push(m);
    const events = (await Promise.all(months.map(eventsForMonth))).flat();
    kept = { key, at: Date.now(), events };
    return events;
  }

  app.get('/api/duefor', async (_req, res) => {
    const list = items();
    const day = today();
    let events: { title: string; start: string }[] = [];
    if (list.length)
      try {
        events = await eventsAround(list, day);
      } catch (e) {
        log.log(`Chalk Planner: due for: ${(e as Error).message}`);
        return res.status(502).json({ error: 'The calendar didn’t answer', items: [] });
      }
    res.set('Cache-Control', 'no-store').json({ items: list.map(it => ({ ...it, ...dueOf(it, events, day) })) });
  });

  app.post('/api/duefor', (req, res) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const title = clean(b.title, 40);
    const words = [
      ...new Set(
        (Array.isArray(b.words) ? b.words : String(b.words ?? '').split(','))
          .map(w => clean(w, 40).toLowerCase())
          .filter(Boolean)
      )
    ].slice(0, 5);
    const unit = b.unit === 'weeks' || b.unit === 'months' ? b.unit : null;
    const every = Math.round(Number(b.every));
    if (!title) return res.status(400).json({ error: 'What is it?' });
    if (!unit || !(every >= 1 && every <= MAX.every[unit]))
      return res.status(400).json({ error: 'How often? Every 1 to 52 weeks, or 1 to 12 months' });
    const list = items();
    const id =
      typeof b.id === 'string' && list.some(it => it.id === b.id) ? b.id : 'd' + crypto.randomBytes(5).toString('hex');
    if (!list.some(it => it.id === id) && list.length >= MAX.items)
      return res.status(400).json({ error: `Up to ${MAX.items} check-ups` });
    q.put.run(id, title, JSON.stringify(words.length ? words : [title.toLowerCase()]), every, unit);
    kept = null;
    broadcast('duefor', {});
    res.json({ ok: true, id });
  });

  app.post('/api/duefor/delete', (req, res) => {
    q.del.run(String((req.body || {}).id ?? ''));
    broadcast('duefor', {});
    res.json({ ok: true });
  });
  return { forget: () => void (kept = null) }; // the calendar changed
}
